/**
 * Supabase Database Schema for QA Testing Platform
 * 
 * This file defines the TypeScript types for our database tables.
 * The actual schema should be created in Supabase using SQL migrations.
 */

export interface TestSuite {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestCase {
  id: string;
  suite_id: string;
  name: string;
  description: string | null;
  file_path: string; // Path to the test file (e.g., "tests/auth/login.spec.ts")
  test_name: string; // The specific test name within the file
  created_at: string;
  updated_at: string;
}

export interface TestRun {
  id: string;
  suite_id: string | null;
  status: 'queued' | 'running' | 'passed' | 'failed' | 'cancelled';
  environment: string; // 'local' | 'staging' | 'production'
  started_at: string | null;
  completed_at: string | null;
  duration: number | null; // Duration in milliseconds
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  created_at: string;
  created_by: string | null;
}

export interface TestResult {
  id: string;
  run_id: string;
  test_case_id: string | null;
  test_name: string; // Full test name (e.g., "Login - successful login")
  status: 'passed' | 'failed' | 'skipped';
  duration: number; // Duration in milliseconds
  error_message: string | null;
  error_stack: string | null;
  screenshot_path: string | null;
  video_path: string | null;
  trace_path: string | null;
  created_at: string;
}

export interface TestArtifact {
  id: string;
  result_id: string;
  type: 'screenshot' | 'video' | 'trace';
  file_path: string;
  file_size: number; // Size in bytes
  created_at: string;
}

/**
 * SQL Schema for Supabase (to be run in Supabase SQL Editor)
 * 
 * Run this SQL in your Supabase local instance:
 */

export const SQL_SCHEMA = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Test Suites table
CREATE TABLE IF NOT EXISTS test_suites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Test Cases table
CREATE TABLE IF NOT EXISTS test_cases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  suite_id UUID REFERENCES test_suites(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  file_path VARCHAR(500) NOT NULL,
  test_name VARCHAR(500) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Test Runs table
CREATE TABLE IF NOT EXISTS test_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  suite_id UUID REFERENCES test_suites(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('queued', 'running', 'passed', 'failed', 'cancelled')),
  environment VARCHAR(50) NOT NULL DEFAULT 'local',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration INTEGER, -- Duration in milliseconds
  total_tests INTEGER DEFAULT 0,
  passed_tests INTEGER DEFAULT 0,
  failed_tests INTEGER DEFAULT 0,
  skipped_tests INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by VARCHAR(255)
);

-- Test Results table
CREATE TABLE IF NOT EXISTS test_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  run_id UUID REFERENCES test_runs(id) ON DELETE CASCADE,
  test_case_id UUID REFERENCES test_cases(id) ON DELETE SET NULL,
  test_name VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('passed', 'failed', 'skipped')),
  duration INTEGER NOT NULL, -- Duration in milliseconds
  error_message TEXT,
  error_stack TEXT,
  screenshot_path VARCHAR(1000),
  video_path VARCHAR(1000),
  trace_path VARCHAR(1000),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Test Artifacts table (for storing file metadata)
CREATE TABLE IF NOT EXISTS test_artifacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  result_id UUID REFERENCES test_results(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('screenshot', 'video', 'trace')),
  file_path VARCHAR(1000) NOT NULL,
  file_size BIGINT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_test_cases_suite_id ON test_cases(suite_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_suite_id ON test_runs(suite_id);
CREATE INDEX IF NOT EXISTS idx_test_runs_status ON test_runs(status);
CREATE INDEX IF NOT EXISTS idx_test_runs_created_at ON test_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_test_results_run_id ON test_results(run_id);
CREATE INDEX IF NOT EXISTS idx_test_results_test_case_id ON test_results(test_case_id);
CREATE INDEX IF NOT EXISTS idx_test_artifacts_result_id ON test_artifacts(result_id);

-- Enable Row Level Security (RLS) - adjust policies as needed
ALTER TABLE test_suites ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_artifacts ENABLE ROW LEVEL SECURITY;

-- Create policies (allow all for now - adjust based on your auth needs)
CREATE POLICY "Allow all operations on test_suites" ON test_suites FOR ALL USING (true);
CREATE POLICY "Allow all operations on test_cases" ON test_cases FOR ALL USING (true);
CREATE POLICY "Allow all operations on test_runs" ON test_runs FOR ALL USING (true);
CREATE POLICY "Allow all operations on test_results" ON test_results FOR ALL USING (true);
CREATE POLICY "Allow all operations on test_artifacts" ON test_artifacts FOR ALL USING (true);
`;
