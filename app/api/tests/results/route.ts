import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { z } from 'zod';

/**
 * GET /api/tests/results
 * 
 * Retrieve test results with filtering and pagination
 * 
 * Query parameters:
 * - runId?: string - Filter by test run ID
 * - suiteId?: string - Filter by test suite ID
 * - status?: 'passed' | 'failed' | 'skipped' | 'running' | 'queued' | 'cancelled'
 * - environment?: string
 * - limit?: number (default: 50)
 * - offset?: number (default: 0)
 */
const querySchema = z.object({
  runId: z.string().uuid().optional(),
  suiteId: z.string().uuid().optional(),
  status: z.enum(['passed', 'failed', 'skipped', 'running', 'queued', 'cancelled']).optional(),
  environment: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
  offset: z.coerce.number().int().nonnegative().default(0),
});

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const params = Object.fromEntries(searchParams.entries());
    const validated = querySchema.parse(params);

    // Get test runs with filters
    const filters: any = {};
    if (validated.suiteId) filters.suiteId = validated.suiteId;
    if (validated.status) filters.status = validated.status;
    
    const runs = await db.getTestRuns({
      ...filters,
      limit: validated.limit,
    });

    // If runId is specified, get detailed results for that run
    if (validated.runId) {
      const run = await db.getTestRun(validated.runId);
      if (!run) {
        return NextResponse.json(
          { error: 'Test run not found' },
          { status: 404 }
        );
      }

      const results = await db.getTestResults(validated.runId);

      return NextResponse.json({
        run,
        results,
        total: results.length,
      });
    }

    // Otherwise, return paginated list of runs
    const total = runs.length;
    const paginatedRuns = runs.slice(validated.offset, validated.offset + validated.limit);

    // For each run, get summary of results
    const runsWithResults = await Promise.all(
      paginatedRuns.map(async (run) => {
        const results = await db.getTestResults(run.id);
        return {
          ...run,
          results: results.slice(0, 10), // Include first 10 results for preview
          totalResults: results.length,
        };
      })
    );

    return NextResponse.json({
      runs: runsWithResults,
      pagination: {
        total,
        limit: validated.limit,
        offset: validated.offset,
        hasMore: validated.offset + validated.limit < total,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error fetching test results:', error);
    return NextResponse.json(
      { error: 'Failed to fetch test results', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
