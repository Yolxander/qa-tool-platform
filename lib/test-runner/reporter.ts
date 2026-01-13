import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';
import { db } from '../db/client';
import { randomUUID } from 'crypto';

interface TestRunContext {
  runId: string;
  suiteId: string | null;
  startTime: number;
  testResults: Array<{
    testCaseId: string | null;
    testName: string;
    status: 'passed' | 'failed' | 'skipped';
    duration: number;
    errorMessage: string | null;
    errorStack: string | null;
    screenshotPath: string | null;
    videoPath: string | null;
    tracePath: string | null;
  }>;
}

/**
 * Custom Playwright Reporter
 * 
 * Stores test results in Supabase database for viewing in the UI
 */
class DatabaseReporter implements Reporter {
  private context: TestRunContext | null = null;
  private config: FullConfig | null = null;

  onBegin(config: FullConfig, suite: Suite) {
    this.config = config;
    // Initialize test run context
    // Note: We'll create the actual run record when we have more info
  }

  async onTestEnd(test: TestCase, result: TestResult) {
    if (!this.context) {
      // Initialize context on first test
      await this.initializeTestRun();
    }

    if (!this.context) return;

    const testName = `${test.parent.title} › ${test.title}`;
    const duration = result.duration;
    
    // Determine status
    let status: 'passed' | 'failed' | 'skipped';
    if (result.status === 'skipped') {
      status = 'skipped';
    } else if (result.status === 'passed') {
      status = 'passed';
    } else {
      status = 'failed';
    }

    // Extract error information
    let errorMessage: string | null = null;
    let errorStack: string | null = null;
    if (result.error) {
      errorMessage = result.error.message || null;
      errorStack = result.error.stack || null;
    }

    // Get artifact paths
    const screenshotPath = result.attachments
      .find(a => a.name === 'screenshot' && a.path)
      ?.path || null;
    
    const videoPath = result.attachments
      .find(a => a.name === 'video' && a.path)
      ?.path || null;
    
    const tracePath = result.attachments
      .find(a => a.name === 'trace' && a.path)
      ?.path || null;

    // Store test result
    this.context.testResults.push({
      testCaseId: null, // Will be linked if test case exists in DB
      testName,
      status,
      duration,
      errorMessage,
      errorStack,
      screenshotPath,
      videoPath,
      tracePath,
    });
  }

  async onEnd(result: FullResult) {
    if (!this.context) return;

    try {
      // Update test run with final status
      const endTime = Date.now();
      const duration = endTime - this.context.startTime;
      
      const totalTests = this.context.testResults.length;
      const passedTests = this.context.testResults.filter(r => r.status === 'passed').length;
      const failedTests = this.context.testResults.filter(r => r.status === 'failed').length;
      const skippedTests = this.context.testResults.filter(r => r.status === 'skipped').length;

      const finalStatus = failedTests > 0 ? 'failed' : 'passed';

      // Update test run
      await db.updateTestRun(this.context.runId, {
        status: finalStatus,
        completed_at: new Date().toISOString(),
        duration,
        total_tests: totalTests,
        passed_tests: passedTests,
        failed_tests: failedTests,
        skipped_tests: skippedTests,
      });

      // Insert all test results
      const resultsToInsert = this.context.testResults.map(tr => ({
        run_id: this.context!.runId,
        test_case_id: tr.testCaseId,
        test_name: tr.testName,
        status: tr.status,
        duration: tr.duration,
        error_message: tr.errorMessage,
        error_stack: tr.errorStack,
        screenshot_path: tr.screenshotPath,
        video_path: tr.videoPath,
        trace_path: tr.tracePath,
      }));

      await db.createTestResults(resultsToInsert);

      // Create artifact records if needed
      for (const tr of this.context.testResults) {
        if (tr.screenshotPath || tr.videoPath || tr.tracePath) {
          // We'll need to get the result ID after insertion
          // For now, we'll handle this in a follow-up query
        }
      }

      console.log(`\n✅ Test run ${this.context.runId} completed: ${passedTests}/${totalTests} passed`);
    } catch (error) {
      console.error('Error storing test results:', error);
    }
  }

  private async initializeTestRun() {
    try {
      // Use run ID from environment if set (when called from executor)
      // Otherwise generate a new one
      const runId = process.env.TEST_RUN_ID || randomUUID();
      const environment = process.env.TEST_ENV || 'local';
      
      // Only create test run if it doesn't exist (when runId is from env, it's already created)
      let testRun;
      if (process.env.TEST_RUN_ID) {
        // Run was already created by executor, just fetch it
        testRun = await db.getTestRun(runId);
        if (!testRun) {
          throw new Error(`Test run ${runId} not found`);
        }
      } else {
        // Create new test run
        testRun = await db.createTestRun({
          suite_id: null,
          status: 'running',
          environment,
          started_at: new Date().toISOString(),
          completed_at: null,
          duration: null,
          total_tests: 0,
          passed_tests: 0,
          failed_tests: 0,
          skipped_tests: 0,
          created_by: null,
        });
      }

      this.context = {
        runId: testRun.id,
        suiteId: testRun.suite_id,
        startTime: Date.now(),
        testResults: [],
      };

      console.log(`\n📊 Test run started: ${runId}`);
    } catch (error) {
      console.error('Error initializing test run:', error);
    }
  }
}

export default DatabaseReporter;
