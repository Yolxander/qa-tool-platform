---
name: QA Testing Platform V1
overview: Build a QA testing platform for MerjjFlow (https://content.hcbetamerjj.com/) with Playwright integration. The platform will allow users to manage, execute, and view test results for auth flows (registration, login, logout, validations) through a Next.js UI with backend API for test execution.
todos:
  - id: phase0-structure
    content: "Create project structure: tests/ directory, API routes, database schema files"
    status: completed
  - id: phase0-dependencies
    content: Install Playwright, database ORM (Drizzle/Prisma), and required dependencies
    status: completed
  - id: phase0-database
    content: Design and implement database schema for test suites, cases, runs, and results
    status: completed
  - id: phase0-config
    content: Set up Playwright configuration with base URL, browsers, and artifact storage
    status: completed
  - id: phase0-test-data
    content: Implement test data strategy (unique emails, cleanup utilities, test credentials)
    status: completed
  - id: phase1-auth-tests
    content: "Implement auth flow tests: registration, login, logout, validations"
    status: pending
  - id: phase1-helpers
    content: Create test helpers and fixtures for reusable auth functions
    status: pending
  - id: phase1-reporter
    content: Build custom Playwright reporter to store results in database
    status: completed
  - id: phase2-runner
    content: Create test runner service to execute Playwright tests programmatically
    status: pending
  - id: phase2-api
    content: Build API routes for test execution, results retrieval, and test CRUD operations
    status: pending
  - id: phase3-test-ui
    content: "Create test management UI: list page, detail page, execution interface"
    status: pending
  - id: phase4-results-ui
    content: "Build results dashboard: overview page, individual run details, artifact viewer"
    status: pending
---

# QA Testing Platform V1 - Implementation Plan

## Architecture Overview

The platform consists of:

- **Frontend**: Next.js dashboard for test management and results viewing
- **Backend API**: Next.js API routes that execute Playwright tests
- **Test Suite**: Playwright test files organized by feature (auth flows)
- **Database**: SQLite (development) / PostgreSQL (production) for test results and metadata
- **Test Runner Service**: Background service to execute Playwright tests via API

## Phase 0: Setup & Foundation

### 0.1 Project Structure

```
qa-tool/
├── app/
│   ├── api/
│   │   └── tests/
│   │       ├── run/route.ts          # API endpoint to trigger test execution
│   │       ├── results/route.ts      # API endpoint to fetch test results
│   │       └── [id]/route.ts         # Individual test CRUD operations
│   ├── dashboard/
│   │   ├── page.tsx                  # Main dashboard (existing)
│   │   └── tests/
│   │       ├── page.tsx              # Test management page
│   │       ├── [id]/page.tsx        # Test detail/edit page
│   │       └── run/page.tsx         # Test execution page
│   └── results/
│       ├── page.tsx                  # Results dashboard
│       └── [id]/page.tsx            # Individual test run results
├── tests/
│   ├── auth/
│   │   ├── registration.spec.ts     # Registration flow tests
│   │   ├── login.spec.ts            # Login flow tests
│   │   ├── logout.spec.ts           # Logout flow tests
│   │   └── validations.spec.ts      # Validation tests
│   ├── fixtures/
│   │   ├── test-data.ts             # Test data generators
│   │   └── auth-helpers.ts          # Auth flow helper functions
│   ├── setup/
│   │   ├── global-setup.ts          # Global test setup
│   │   └── test-data-cleanup.ts     # Test data cleanup utilities
│   └── playwright.config.ts         # Playwright configuration
├── lib/
│   ├── db/
│   │   ├── schema.ts                # Database schema (Drizzle ORM)
│   │   ├── migrations/              # Database migrations
│   │   └── client.ts                # Database client
│   ├── test-runner/
│   │   ├── executor.ts              # Test execution service
│   │   └── reporter.ts              # Custom reporter for storing results
│   └── utils/
│       └── test-helpers.ts          # Test utility functions
└── prisma/                          # ORM schema (if using Prisma instead)
```

### 0.2 Dependencies to Add

**Playwright & Testing:**

- `@playwright/test` - Core Playwright testing framework
- `playwright` - Playwright browser automation

**Database:**

- `drizzle-orm` - TypeScript ORM (or `prisma` as alternative)
- `better-sqlite3` - SQLite driver (dev) or `pg` for PostgreSQL (prod)

**API & Utilities:**

- `zod` - Schema validation (already installed)
- `date-fns` - Date formatting for results

### 0.3 Environment Configuration

Create `.env.local`:

```env
# Test Target
TEST_BASE_URL=https://content.hcbetamerjj.com/
TEST_ENV=staging  # local | staging | production

# Database
DATABASE_URL=file:./data/test-results.db  # SQLite for dev
# DATABASE_URL=postgresql://...  # PostgreSQL for prod

# Test Execution
PLAYWRIGHT_BROWSERS_PATH=./playwright-browsers
TEST_TIMEOUT=30000
TEST_RETRIES=2
```

### 0.4 Database Schema

**Tables:**

- `test_suites` - Test suite definitions
- `test_cases` - Individual test case definitions
- `test_runs` - Test execution records
- `test_results` - Individual test result details
- `test_artifacts` - Screenshots, videos, traces

**Key Fields:**

- Test runs: `id`, `suite_id`, `status`, `started_at`, `completed_at`, `duration`, `environment`
- Test results: `id`, `run_id`, `test_case_id`, `status`, `error_message`, `screenshot_path`, `video_path`

### 0.5 Test Data Strategy

**Approach:**

- Use unique email prefixes with timestamps: `test-{timestamp}@example.com`
- Implement test data cleanup in `global-setup.ts` and `global-teardown.ts`
- Create test user accounts with known credentials stored in environment variables
- Use test isolation: each test creates its own data when needed

**Files:**

- `tests/fixtures/test-data.ts` - Test data generators
- `tests/setup/test-data-cleanup.ts` - Cleanup utilities

### 0.6 Playwright Configuration

**Key Settings:**

- Multi-browser support (Chromium, Firefox, WebKit) - configurable
- Screenshots on failure
- Video recording on failure
- Trace on failure
- Retry logic (2 retries for flaky tests)
- Timeout configuration (30s default)
- Base URL: `https://content.hcbetamerjj.com/`

**File:** `tests/playwright.config.ts`

## Phase 1: Test Infrastructure

### 1.1 Playwright Test Setup

**Files to Create:**

- `tests/playwright.config.ts` - Main Playwright configuration
- `tests/setup/global-setup.ts` - Pre-test setup (browser launch, auth state)
- `tests/setup/global-teardown.ts` - Post-test cleanup

**Configuration Features:**

- Environment-based base URLs
- Browser selection (all browsers or specific)
- Artifact storage paths
- Custom reporter integration

### 1.2 Auth Flow Test Implementation

**Registration Tests** (`tests/auth/registration.spec.ts`):

- Successful registration with valid data
- Registration with existing email (validation)
- Registration with missing required fields
- Registration with invalid email format
- Registration with weak password (if applicable)

**Login Tests** (`tests/auth/login.spec.ts`):

- Successful login with valid credentials
- Login with incorrect password
- Login with non-existent email
- Login with missing fields
- "Remember me" functionality (if present)

**Logout Tests** (`tests/auth/logout.spec.ts`):

- Successful logout
- Logout redirects to correct page
- Session is cleared after logout

**Validation Tests** (`tests/auth/validations.spec.ts`):

- Form field validations (email format, password strength, etc.)
- Error message display
- Required field indicators

### 1.3 Test Helpers & Fixtures

**Files:**

- `tests/fixtures/auth-helpers.ts` - Reusable auth flow functions
  - `registerUser(email, password)`
  - `loginUser(email, password)`
  - `logoutUser()`
  - `getAuthState()`
- `tests/fixtures/test-data.ts` - Test data generators
  - `generateTestEmail()`
  - `generateTestPassword()`
  - `getTestCredentials()`

### 1.4 Custom Playwright Reporter

**File:** `lib/test-runner/reporter.ts`

**Purpose:** Capture test results and store in database instead of just HTML reports

**Features:**

- Intercept test results during execution
- Store results in database in real-time
- Link screenshots/videos to test results
- Generate structured JSON for API consumption

## Phase 2: Backend API (Test Execution)

### 2.1 Test Runner Service

**File:** `lib/test-runner/executor.ts`

**Functionality:**

- Execute Playwright tests programmatically
- Accept test suite/case selection
- Return execution results
- Handle timeouts and errors
- Store results in database

**Key Methods:**

- `runTestSuite(suiteId: string)`
- `runTestCase(testCaseId: string)`
- `runAllTests()`
- `getTestStatus(runId: string)`

### 2.2 API Routes

**`app/api/tests/run/route.ts`** (POST):

- Accept: `{ suiteId?: string, testCaseIds?: string[], environment?: string }`
- Execute tests via Test Runner Service
- Return: `{ runId: string, status: 'queued' | 'running' }`
- Run tests asynchronously (background job)

**`app/api/tests/results/route.ts`** (GET):

- Query params: `runId`, `suiteId`, `status`, `limit`, `offset`
- Return: Paginated test results with metadata

**`app/api/tests/[id]/route.ts`**:

- GET: Fetch test case/suite definition
- PUT: Update test case/suite
- DELETE: Delete test case/suite

**`app/api/tests/route.ts`** (GET, POST):

- GET: List all test suites/cases
- POST: Create new test case/suite

## Phase 3: Test Management UI

### 3.1 Test List Page

**File:** `app/dashboard/tests/page.tsx`

**Features:**

- Table/list of all test suites and cases
- Filter by status, suite, last run date
- Quick actions: Run, Edit, Delete
- Test status indicators (pass/fail/skipped)
- Last run information

**Components:**

- `components/test-list.tsx` - Test list table
- `components/test-filter.tsx` - Filter controls
- `components/test-status-badge.tsx` - Status indicators

### 3.2 Test Detail/Edit Page

**File:** `app/dashboard/tests/[id]/page.tsx`

**Features:**

- View test case details (name, description, steps)
- Edit test configuration
- View test history (previous runs)
- Run test from detail page
- Test code preview (read-only for V1)

**Components:**

- `components/test-detail.tsx` - Test detail view
- `components/test-history.tsx` - Previous run history
- `components/test-editor.tsx` - Test configuration editor (V1: basic fields)

### 3.3 Test Execution Page

**File:** `app/dashboard/tests/run/page.tsx`

**Features:**

- Select tests to run (checkboxes)
- Select environment (staging/prod)
- Start test execution
- Real-time execution status (polling)
- Progress indicator
- Cancel execution option

**Components:**

- `components/test-runner.tsx` - Test execution interface
- `components/test-progress.tsx` - Progress indicator
- `components/test-queue.tsx` - Queued/running tests list

## Phase 4: Results Dashboard

### 4.1 Results Overview Page

**File:** `app/results/page.tsx`

**Features:**

- Test run summary cards (total runs, pass rate, failure rate)
- Recent test runs table
- Filter by date range, status, environment
- Charts: Pass/fail trends, execution time trends
- Quick links to detailed results

**Components:**

- `components/results-summary.tsx` - Summary cards
- `components/results-chart.tsx` - Trend charts
- `components/results-table.tsx` - Recent runs table

### 4.2 Individual Test Run Results

**File:** `app/results/[id]/page.tsx`

**Features:**

- Test run metadata (date, duration, environment)
- Individual test case results with status
- Screenshots on failure
- Video playback (if available)
- Error messages and stack traces
- Download artifacts option
- Share results link

**Components:**

- `components/test-run-detail.tsx` - Run detail view
- `components/test-artifact-viewer.tsx` - Screenshot/video viewer
- `components/test-error-detail.tsx` - Error display

## Phase 5: Integration & Polish

### 5.1 Database Migrations

- Set up migration system (Drizzle Kit or Prisma Migrate)
- Create initial schema migrations
- Seed initial test suite data

### 5.2 Error Handling

- API error handling and validation
- Test execution error recovery
- User-friendly error messages
- Logging system for debugging

### 5.3 Documentation

- Update README with setup instructions
- Test execution guide
- API documentation
- Contributing guidelines for adding new tests

### 5.4 CI/CD Integration (Optional V1)

- GitHub Actions workflow for automated test runs
- Scheduled test execution
- Slack/email notifications on failures

## Implementation Order

1. **Phase 0** - Setup project structure, dependencies, database schema
2. **Phase 1** - Implement Playwright tests for auth flows
3. **Phase 2** - Build backend API for test execution
4. **Phase 3** - Create test management UI
5. **Phase 4** - Build results dashboard
6. **Phase 5** - Integration, error handling, documentation

## Success Criteria for Phase 0

- [ ] Project structure created
- [ ] Dependencies installed
- [ ] Database schema defined and migrated
- [ ] Playwright configured with base URL
- [ ] Test data strategy implemented
- [ ] Can run one smoke test locally and see HTML report
- [ ] README updated with setup instructions