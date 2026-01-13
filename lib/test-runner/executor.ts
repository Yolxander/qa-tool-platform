import { chromium, type FullConfig, type FullResult } from '@playwright/test';
import { exec } from 'child_process';
import { promisify } from 'util';
import { db } from '../db/client';
import path from 'path';
import { randomUUID } from 'crypto';

const execAsync = promisify(exec);

export interface TestExecutionOptions {
  suiteId?: string;
  testCaseIds?: string[];
  testFiles?: string[]; // e.g., ['tests/auth/login.spec.ts']
  testNames?: string[]; // e.g., ['Login Flow › should successfully login']
  environment?: string;
  reporter?: string; // Path to custom reporter
}

export interface TestExecutionResult {
  runId: string;
  status: 'queued' | 'running' | 'passed' | 'failed' | 'cancelled';
  output?: string;
  error?: string;
}

/**
 * Test Runner Service
 * 
 * Executes Playwright tests programmatically and stores results in the database
 */
export class TestExecutor {
  private runningTests: Map<string, { process: any; startTime: number }> = new Map();

  /**
   * Run a test suite
   */
  async runTestSuite(suiteId: string, environment: string = 'local'): Promise<TestExecutionResult> {
    // Get test suite from database
    const suite = await db.getTestSuite(suiteId);
    if (!suite) {
      throw new Error(`Test suite ${suiteId} not found`);
    }

    // Get all test cases for this suite
    const testCases = await db.getTestCases(suiteId);
    
    // Extract test files and names
    const testFiles = [...new Set(testCases.map(tc => tc.file_path))];
    const testNames = testCases.map(tc => tc.test_name);

    return this.runTests({
      suiteId,
      testFiles,
      testNames,
      environment,
    });
  }

  /**
   * Run specific test cases
   */
  async runTestCases(
    testCaseIds: string[],
    environment: string = 'local'
  ): Promise<TestExecutionResult> {
    // Get test cases from database
    const testCases = await Promise.all(
      testCaseIds.map(id => db.getTestCase(id))
    );

    // Extract test files and names
    const testFiles = [...new Set(testCases.map(tc => tc.file_path))];
    const testNames = testCases.map(tc => tc.test_name);

    // Get suite ID if all cases belong to same suite
    const suiteIds = [...new Set(testCases.map(tc => tc.suite_id))];
    const suiteId = suiteIds.length === 1 ? suiteIds[0] : undefined;

    return this.runTests({
      suiteId,
      testCaseIds,
      testFiles,
      testNames,
      environment,
    });
  }

  /**
   * Run all tests
   */
  async runAllTests(environment: string = 'local'): Promise<TestExecutionResult> {
    return this.runTests({
      environment,
    });
  }

  /**
   * Run tests with specified options
   */
  async runTests(options: TestExecutionOptions): Promise<TestExecutionResult> {
    const runId = randomUUID();
    const environment = options.environment || 'local';
    
    // Create test run record
    const testRun = await db.createTestRun({
      suite_id: options.suiteId || null,
      status: 'queued',
      environment,
      started_at: null,
      completed_at: null,
      duration: null,
      total_tests: 0,
      passed_tests: 0,
      failed_tests: 0,
      skipped_tests: 0,
      created_by: null,
    });

    // Start test execution asynchronously
    this.executeTests(runId, options).catch(error => {
      console.error(`Test execution error for run ${runId}:`, error);
      db.updateTestRun(runId, {
        status: 'failed',
        completed_at: new Date().toISOString(),
      }).catch(console.error);
    });

    return {
      runId: testRun.id,
      status: 'queued',
    };
  }

  /**
   * Execute tests using Playwright CLI
   */
  private async executeTests(runId: string, options: TestExecutionOptions): Promise<void> {
    try {
      // Update status to running
      await db.updateTestRun(runId, {
        status: 'running',
        started_at: new Date().toISOString(),
      });

      // Build Playwright command
      const projectRoot = process.cwd();
      const configPath = path.join(projectRoot, 'tests', 'playwright.config.ts');
      
      let command = `npx playwright test`;
      
      // Add test files if specified
      if (options.testFiles && options.testFiles.length > 0) {
        command += ` ${options.testFiles.join(' ')}`;
      } else if (options.testCaseIds && options.testCaseIds.length > 0) {
        // If specific test cases, we need to filter by test name
        // For now, run the files containing those tests
        const testCases = await Promise.all(
          options.testCaseIds.map(id => db.getTestCase(id))
        );
        const testFiles = [...new Set(testCases.map(tc => tc.file_path))];
        command += ` ${testFiles.join(' ')}`;
      }

      // Add grep pattern for specific test names
      if (options.testNames && options.testNames.length > 0) {
        // Escape test names for grep
        const grepPattern = options.testNames
          .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('|');
        command += ` --grep "${grepPattern}"`;
      }

      // Add reporter (custom database reporter)
      const reporterPath = path.join(projectRoot, 'lib', 'test-runner', 'reporter.ts');
      command += ` --reporter=${reporterPath}`;
      command += ` --reporter=list`;
      command += ` --reporter=html`;

      // Set environment variable for reporter to know the run ID
      const env = {
        ...process.env,
        TEST_RUN_ID: runId,
        TEST_ENV: options.environment || 'local',
        TEST_BASE_URL: process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com',
      };

      // Execute command
      const startTime = Date.now();
      const { stdout, stderr } = await execAsync(command, {
        cwd: projectRoot,
        env,
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      });

      const duration = Date.now() - startTime;

      // Parse results from stdout/stderr
      // The custom reporter should have already updated the database
      // But we'll verify and update the run status
      const run = await db.getTestRun(runId);
      if (run) {
        // Reporter should have updated this, but ensure it's set
        if (run.status === 'running') {
          // Check if there were any failures in the output
          const hasFailures = stderr.includes('failed') || stdout.includes('failed');
          await db.updateTestRun(runId, {
            status: hasFailures ? 'failed' : 'passed',
            completed_at: new Date().toISOString(),
            duration,
          });
        }
      }

      // Store output for debugging
      console.log(`Test run ${runId} completed`);
      console.log(stdout);
      if (stderr) {
        console.error(stderr);
      }
    } catch (error: any) {
      console.error(`Test execution failed for run ${runId}:`, error);
      
      // Update run status to failed
      await db.updateTestRun(runId, {
        status: 'failed',
        completed_at: new Date().toISOString(),
        duration: Date.now() - (await db.getTestRun(runId)).started_at 
          ? Date.now() - new Date((await db.getTestRun(runId)).started_at!).getTime() 
          : null,
      });

      throw error;
    }
  }

  /**
   * Get status of a running test
   */
  async getTestStatus(runId: string): Promise<TestExecutionResult> {
    const run = await db.getTestRun(runId);
    if (!run) {
      throw new Error(`Test run ${runId} not found`);
    }

    return {
      runId: run.id,
      status: run.status,
    };
  }

  /**
   * Cancel a running test
   */
  async cancelTest(runId: string): Promise<void> {
    const running = this.runningTests.get(runId);
    if (running) {
      // Kill the process
      if (running.process) {
        running.process.kill();
      }
      this.runningTests.delete(runId);
    }

    // Update status in database
    await db.updateTestRun(runId, {
      status: 'cancelled',
      completed_at: new Date().toISOString(),
    });
  }
}

// Export singleton instance
export const testExecutor = new TestExecutor();
