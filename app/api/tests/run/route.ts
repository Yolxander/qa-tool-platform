import { NextRequest, NextResponse } from 'next/server';
import { testExecutor } from '@/lib/test-runner/executor';
import { z } from 'zod';

/**
 * POST /api/tests/run
 * 
 * Execute tests asynchronously
 * 
 * Request body:
 * {
 *   suiteId?: string;
 *   testCaseIds?: string[];
 *   testFiles?: string[];
 *   testNames?: string[];
 *   environment?: string;
 * }
 * 
 * Response:
 * {
 *   runId: string;
 *   status: 'queued' | 'running';
 * }
 */
const runTestsSchema = z.object({
  suiteId: z.string().uuid().optional(),
  testCaseIds: z.array(z.string().uuid()).optional(),
  testFiles: z.array(z.string()).optional(),
  testNames: z.array(z.string()).optional(),
  environment: z.enum(['local', 'staging', 'production']).default('local'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = runTestsSchema.parse(body);

    let result;
    
    if (validated.suiteId) {
      // Run entire test suite
      result = await testExecutor.runTestSuite(validated.suiteId, validated.environment);
    } else if (validated.testCaseIds && validated.testCaseIds.length > 0) {
      // Run specific test cases
      result = await testExecutor.runTestCases(validated.testCaseIds, validated.environment);
    } else if (validated.testFiles && validated.testFiles.length > 0) {
      // Run specific test files
      result = await testExecutor.runTests({
        testFiles: validated.testFiles,
        testNames: validated.testNames,
        environment: validated.environment,
      });
    } else {
      // Run all tests
      result = await testExecutor.runAllTests(validated.environment);
    }

    return NextResponse.json(result, { status: 202 }); // 202 Accepted (async operation)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error executing tests:', error);
    return NextResponse.json(
      { error: 'Failed to execute tests', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
