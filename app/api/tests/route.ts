import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { z } from 'zod';

/**
 * GET /api/tests
 * 
 * List all test suites and test cases
 * 
 * Query parameters:
 * - suiteId?: string - Filter test cases by suite
 * - includeCases?: boolean - Include test cases in response (default: true)
 */
const querySchema = z.object({
  suiteId: z.string().uuid().optional(),
  includeCases: z.coerce.boolean().default(true),
});

/**
 * POST /api/tests
 * 
 * Create a new test suite or test case
 * 
 * Request body:
 * {
 *   type: 'suite' | 'case';
 *   name: string;
 *   description?: string;
 *   suiteId?: string; // Required if type is 'case'
 *   filePath?: string; // Required if type is 'case'
 *   testName?: string; // Required if type is 'case'
 * }
 */
const createTestSchema = z.object({
  type: z.enum(['suite', 'case']),
  name: z.string().min(1),
  description: z.string().optional(),
  suiteId: z.string().uuid().optional(),
  filePath: z.string().optional(),
  testName: z.string().optional(),
}).refine(
  (data) => {
    if (data.type === 'case') {
      return !!data.suiteId && !!data.filePath && !!data.testName;
    }
    return true;
  },
  {
    message: 'suiteId, filePath, and testName are required when type is "case"',
  }
);

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const params = Object.fromEntries(searchParams.entries());
    const validated = querySchema.parse(params);

    const suites = await db.getTestSuites();
    const cases = validated.includeCases
      ? await db.getTestCases(validated.suiteId)
      : [];

    // Group cases by suite
    const suitesWithCases = suites.map(suite => ({
      ...suite,
      testCases: cases.filter(tc => tc.suite_id === suite.id),
    }));

    return NextResponse.json({
      suites: suitesWithCases,
      totalSuites: suites.length,
      totalCases: cases.length,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error fetching tests:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tests', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = createTestSchema.parse(body);

    if (validated.type === 'suite') {
      const suite = await db.createTestSuite({
        name: validated.name,
        description: validated.description || null,
      });

      return NextResponse.json(suite, { status: 201 });
    } else {
      // Create test case
      if (!validated.suiteId || !validated.filePath || !validated.testName) {
        return NextResponse.json(
          { error: 'suiteId, filePath, and testName are required for test cases' },
          { status: 400 }
        );
      }

      const testCase = await db.createTestCase({
        suite_id: validated.suiteId,
        name: validated.name,
        description: validated.description || null,
        file_path: validated.filePath,
        test_name: validated.testName,
      });

      return NextResponse.json(testCase, { status: 201 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating test:', error);
    return NextResponse.json(
      { error: 'Failed to create test', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
