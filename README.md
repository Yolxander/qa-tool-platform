# QA Testing Platform

A comprehensive QA testing platform for MerjjFlow (https://content.hcbetamerjj.com/) built with Next.js, Playwright, and Supabase. This platform allows you to manage, execute, and view test results for critical UI flows.

## Features

- **Test Management**: Create, organize, and manage test suites and cases
- **Test Execution**: Run Playwright tests directly from the UI
- **Results Dashboard**: View test results with screenshots, videos, and detailed error messages
- **Auth Flow Testing**: V1 focuses on authentication flows (registration, login, logout, validations)
- **Multi-browser Support**: Test on Chromium, Firefox, and WebKit
- **Artifact Storage**: Automatic screenshots, videos, and traces on test failures

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Testing**: Playwright
- **Database**: Supabase (PostgreSQL)
- **UI Components**: Radix UI, shadcn/ui

## Prerequisites

- Node.js 20+ 
- npm or yarn
- Supabase CLI (for local development)
- Playwright browsers (installed automatically)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase Local Development

If you haven't already, start Supabase locally:

```bash
supabase start
```

This will provide you with:
- API URL: http://127.0.0.1:54321
- Database URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
- Studio URL: http://127.0.0.1:54323

### 3. Run Database Migrations

Open Supabase Studio at http://127.0.0.1:54323 and run the SQL migration from:
```
supabase/migrations/001_initial_schema.sql
```

Or use the Supabase CLI:
```bash
supabase db reset
```

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Test Target
TEST_BASE_URL=https://content.hcbetamerjj.com/
TEST_ENV=staging

# Supabase Local Development
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres

# Test Execution
PLAYWRIGHT_BROWSERS_PATH=./playwright-browsers
TEST_TIMEOUT=30000
TEST_RETRIES=2

# Test Data
TEST_USER_EMAIL_PREFIX=test-qa
TEST_USER_PASSWORD=TestPassword123!
```

Get your Supabase keys from the output of `supabase start` or from Supabase Studio.

### 5. Install Playwright Browsers

```bash
npx playwright install
```

This will install Chromium, Firefox, and WebKit browsers needed for testing.

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Running Tests

### Run All Tests

```bash
npm test
```

### Run Tests with UI Mode

```bash
npm run test:ui
```

### Run Auth Tests Only

```bash
npm run test:auth
```

### Debug Tests

```bash
npm run test:debug
```

### View Test Report

After running tests, view the HTML report:

```bash
npm run test:report
```

## Project Structure

```
qa-tool/
├── app/
│   ├── api/tests/          # API routes for test execution and results
│   ├── dashboard/tests/    # Test management UI pages
│   └── results/            # Test results dashboard pages
├── tests/
│   ├── auth/               # Authentication flow tests
│   ├── fixtures/           # Test data and helper functions
│   └── setup/              # Global setup and teardown
├── lib/
│   ├── db/                 # Supabase client and database helpers
│   ├── test-runner/        # Test execution service
│   └── utils/              # Utility functions
├── supabase/
│   └── migrations/         # Database migrations
└── tests/
    └── playwright.config.ts # Playwright configuration
```

## V1 Scope

### In Scope
- ✅ Registration flow tests
- ✅ Login flow tests
- ✅ Logout flow tests
- ✅ Basic validation tests (wrong password, missing fields)
- ✅ Test management UI
- ✅ Results dashboard

### Out of Scope (Future)
- Full role permissions testing
- Billing flow tests
- Dashboard functionality tests
- Content editing tests
- Visual regression testing
- Load/performance testing

## Test Data Strategy

The platform uses a test data strategy to avoid flaky tests:

- **Unique Emails**: Generated with timestamp and random number (e.g., `test-qa-1234567890-1234@example.com`)
- **Test Credentials**: Configurable via environment variables
- **Data Cleanup**: Utilities available for cleaning up test data after runs

## Database Schema

The platform uses the following main tables:

- `test_suites` - Test suite definitions
- `test_cases` - Individual test case definitions
- `test_runs` - Test execution records
- `test_results` - Individual test result details
- `test_artifacts` - Screenshots, videos, traces metadata

## Development

### Adding New Tests

1. Create test files in `tests/auth/` (or appropriate directory)
2. Use helper functions from `tests/fixtures/` for common operations
3. Follow Playwright best practices for selectors and assertions

### API Development

API routes are located in `app/api/tests/`:
- `POST /api/tests/run` - Execute tests
- `GET /api/tests/results` - Fetch test results
- `GET/PUT/DELETE /api/tests/[id]` - Test CRUD operations

## Troubleshooting

### Playwright Browsers Not Found

Run `npx playwright install` to install required browsers.

### Supabase Connection Issues

1. Verify Supabase is running: `supabase status`
2. Check environment variables in `.env.local`
3. Verify database migrations have been applied

### Test Failures

1. Check test artifacts (screenshots, videos) in `test-results/artifacts/`
2. Review error messages in the test report
3. Verify the target site is accessible: `https://content.hcbetamerjj.com/`

## Next Steps

After completing Phase 0 setup:

1. **Phase 1**: Implement auth flow tests
2. **Phase 2**: Build backend API for test execution
3. **Phase 3**: Create test management UI
4. **Phase 4**: Build results dashboard

## License

Private - Internal use only
