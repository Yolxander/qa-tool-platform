import { NextRequest, NextResponse } from 'next/server';
import { testExecutor } from '@/lib/test-runner/executor';
import { db } from '@/lib/db/client';

/**
 * GET /api/tests/runs/[id]
 * 
 * Get status and details of a test run
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const run = await db.getTestRun(id);
    if (!run) {
      return NextResponse.json(
        { error: 'Test run not found' },
        { status: 404 }
      );
    }

    // Get test results for this run
    const results = await db.getTestResults(id);

    return NextResponse.json({
      ...run,
      results,
    });
  } catch (error) {
    console.error('Error fetching test run:', error);
    return NextResponse.json(
      { error: 'Failed to fetch test run', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tests/runs/[id]
 * 
 * Cancel a running test
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await testExecutor.cancelTest(id);

    return NextResponse.json({ success: true, message: 'Test run cancelled' });
  } catch (error) {
    console.error('Error cancelling test run:', error);
    return NextResponse.json(
      { error: 'Failed to cancel test run', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
