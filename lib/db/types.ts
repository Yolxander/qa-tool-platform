// TypeScript types for database tables

export interface TestSuite {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface TestCase {
  id: string
  suite_id: string | null
  name: string
  description: string | null
  file_path: string
  test_function: string
  status: 'active' | 'disabled' | 'deprecated'
  created_at: string
  updated_at: string
}

export interface TestRun {
  id: string
  suite_id: string | null
  status: 'queued' | 'running' | 'passed' | 'failed' | 'cancelled'
  environment: 'local' | 'staging' | 'production'
  started_at: string | null
  completed_at: string | null
  duration_ms: number | null
  total_tests: number
  passed_tests: number
  failed_tests: number
  skipped_tests: number
  error_message: string | null
  created_at: string
}

export interface TestResult {
  id: string
  run_id: string
  test_case_id: string | null
  status: 'passed' | 'failed' | 'skipped' | 'timed_out'
  duration_ms: number | null
  error_message: string | null
  error_stack: string | null
  screenshot_path: string | null
  video_path: string | null
  trace_path: string | null
  created_at: string
}

export interface TestArtifact {
  id: string
  result_id: string
  type: 'screenshot' | 'video' | 'trace'
  file_path: string
  file_size_bytes: number | null
  created_at: string
}
