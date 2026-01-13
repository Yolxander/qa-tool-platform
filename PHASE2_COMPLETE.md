# Phase 2: Backend API (Test Execution) - Complete

## Summary

Phase 2 has been successfully implemented, providing a complete backend API for test execution, results retrieval, and test management.

## Implemented Components

### 1. Test Runner Service (`lib/test-runner/executor.ts`)

A comprehensive test execution service that:
- Executes Playwright tests programmatically via CLI
- Supports running test suites, specific test cases, or all tests
- Handles asynchronous test execution
- Integrates with the database reporter to store results
- Provides status tracking and cancellation capabilities

**Key Methods:**
- `runTestSuite(suiteId, environment)` - Run all tests in a suite
- `runTestCases(testCaseIds, environment)` - Run specific test cases
- `runAllTests(environment)` - Run all available tests
- `getTestStatus(runId)` - Get current status of a test run
- `cancelTest(runId)` - Cancel a running test

### 2. API Routes

#### `/api/tests/run` (POST)
- **Purpose**: Execute tests asynchronously
- **Request Body**:
  ```json
  {
    "suiteId": "uuid",           // Optional: Run entire suite
    "testCaseIds": ["uuid"],      // Optional: Run specific cases
    "testFiles": ["path"],        // Optional: Run specific files
    "testNames": ["name"],        // Optional: Run specific tests
    "environment": "local"        // Optional: local | staging | production
  }
  ```
- **Response**: `{ runId: string, status: 'queued' | 'running' }`
- **Status Code**: 202 Accepted (async operation)

#### `/api/tests/results` (GET)
- **Purpose**: Retrieve test results with filtering and pagination
- **Query Parameters**:
  - `runId` - Get detailed results for a specific run
  - `suiteId` - Filter by suite
  - `status` - Filter by status (passed/failed/skipped/running/queued/cancelled)
  - `environment` - Filter by environment
  - `limit` - Pagination limit (default: 50, max: 100)
  - `offset` - Pagination offset (default: 0)
- **Response**: Paginated test runs with results

#### `/api/tests` (GET, POST)
- **GET**: List all test suites and test cases
  - Query params: `suiteId`, `includeCases`
- **POST**: Create new test suite or test case
  - Body: `{ type: 'suite' | 'case', name, description, ... }`

#### `/api/tests/[id]` (GET, PUT, DELETE)
- **GET**: Get specific test suite or test case by ID
- **PUT**: Update test suite or test case
- **DELETE**: Delete test suite or test case

#### `/api/tests/runs/[id]` (GET, DELETE)
- **GET**: Get status and details of a test run
- **DELETE**: Cancel a running test

### 3. Database Client Updates (`lib/db/client.ts`)

Added helper functions:
- `updateTestSuite(id, updates)` - Update test suite
- `updateTestCase(id, updates)` - Update test case
- `deleteTestSuite(id)` - Delete test suite
- `deleteTestCase(id)` - Delete test case

### 4. Reporter Integration (`lib/test-runner/reporter.ts`)

Updated the custom reporter to:
- Use `TEST_RUN_ID` environment variable when set (from executor)
- Link test results to existing test runs created by the executor
- Support both standalone execution and API-triggered execution

## API Usage Examples

### Execute All Tests
```bash
curl -X POST http://localhost:3000/api/tests/run \
  -H "Content-Type: application/json" \
  -d '{"environment": "local"}'
```

### Execute Test Suite
```bash
curl -X POST http://localhost:3000/api/tests/run \
  -H "Content-Type: application/json" \
  -d '{"suiteId": "uuid-here", "environment": "staging"}'
```

### Execute Specific Test Cases
```bash
curl -X POST http://localhost:3000/api/tests/run \
  -H "Content-Type: application/json" \
  -d '{"testCaseIds": ["uuid1", "uuid2"], "environment": "local"}'
```

### Get Test Results
```bash
curl "http://localhost:3000/api/tests/results?runId=uuid-here"
```

### Get Test Run Status
```bash
curl "http://localhost:3000/api/tests/runs/uuid-here"
```

### List All Tests
```bash
curl "http://localhost:3000/api/tests?includeCases=true"
```

## Architecture

```
┌─────────────┐
│   Next.js   │
│  API Route  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Test      │
│  Executor   │
└──────┬──────┘
       │
       ▼
┌─────────────┐      ┌──────────────┐
│ Playwright  │─────▶│   Database   │
│    CLI      │      │   Reporter   │
└─────────────┘      └──────┬───────┘
                             │
                             ▼
                      ┌──────────────┐
                      │   Supabase   │
                      │   Database   │
                      └──────────────┘
```

## Key Features

1. **Asynchronous Execution**: Tests run in the background, API returns immediately with run ID
2. **Status Tracking**: Real-time status updates via database
3. **Flexible Execution**: Run suites, cases, files, or all tests
4. **Environment Support**: Execute tests against different environments
5. **Error Handling**: Comprehensive error handling with proper HTTP status codes
6. **Validation**: Request validation using Zod schemas
7. **Pagination**: Efficient result retrieval with pagination support

## Next Steps

Phase 2 is complete. Ready to proceed with:
- **Phase 3**: Test Management UI
- **Phase 4**: Results Dashboard

## Testing the API

1. **Start Next.js dev server**:
   ```bash
   npm run dev
   ```

2. **Ensure Supabase is running** (local development):
   ```bash
   supabase start
   ```

3. **Test the API** using the examples above or use a tool like Postman/Insomnia

## Notes

- The executor uses `npx playwright test` CLI command to run tests
- Test execution is asynchronous - the API returns immediately with a run ID
- Results are stored in the database via the custom reporter
- The reporter automatically links results to the test run created by the executor
- All API routes include proper error handling and validation
