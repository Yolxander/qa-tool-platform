import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { z } from 'zod';

/**
 * GET /api/tests/[id]
 * 
 * Get a specific test suite or test case by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Try to get as test suite first
    try {
      const suite = await db.getTestSuite(id);
      const cases = await db.getTestCases(id);
      return NextResponse.json({
        ...suite,
        testCases: cases,
      });
    } catch {
      // Not a suite, try test case
      const testCase = await db.getTestCase(id);
      return NextResponse.json(testCase);
    }
  } catch (error) {
    console.error('Error fetching test:', error);
    return NextResponse.json(
      { error: 'Test not found', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 404 }
    );
  }
}

/**
 * PUT /api/tests/[id]
 * 
 * Update a test suite or test case
 * 
 * Request body:
 * {
 *   name?: string;
 *   description?: string;
 *   // For test cases only:
 *   filePath?: string;
 *   testName?: string;
 * }
 */
const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  filePath: z.string().optional(),
  testName: z.string().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = updateSchema.parse(body);

    // Try to update as test suite first
    try {
      const suite = await db.getTestSuite(id);
      const updated = await db.updateTestSuite(id, {
        name: validated.name ?? suite.name,
        description: validated.description ?? suite.description,
      });
      return NextResponse.json(updated);
    } catch {
      // Not a suite, try test case
      const testCase = await db.getTestCase(id);
      const updated = await db.updateTestCase(id, {
        name: validated.name ?? testCase.name,
        description: validated.description ?? testCase.description,
        file_path: validated.filePath ?? testCase.file_path,
        test_name: validated.testName ?? testCase.test_name,
      });
      return NextResponse.json(updated);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating test:', error);
    return NextResponse.json(
      { error: 'Failed to update test', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tests/[id]
 * 
 * Delete a test suite or test case
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Try to delete as test suite first
    try {
      await db.getTestSuite(id);
      await db.deleteTestSuite(id);
      return NextResponse.json({ success: true, message: 'Test suite deleted' });
    } catch {
      // Not a suite, try test case
      await db.getTestCase(id);
      await db.deleteTestCase(id);
      return NextResponse.json({ success: true, message: 'Test case deleted' });
    }
  } catch (error) {
    console.error('Error deleting test:', error);
    return NextResponse.json(
      { error: 'Failed to delete test', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
