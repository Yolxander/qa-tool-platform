# Phase 0 Setup Checklist

## ✅ Completed

- [x] Project structure created (tests/, API routes, lib/ directories)
- [x] Dependencies installed (Playwright, Supabase client, date-fns)
- [x] Playwright configuration created (`tests/playwright.config.ts`)
- [x] Supabase database schema defined (`lib/db/schema.ts` and migration file)
- [x] Database client setup (`lib/db/client.ts`)
- [x] Test data utilities created (`tests/fixtures/test-data.ts`)
- [x] Auth helper functions created (`tests/fixtures/auth-helpers.ts`)
- [x] Global setup/teardown files created
- [x] Test cleanup utilities created
- [x] Package.json scripts added
- [x] README updated with setup instructions

## 🔧 Manual Steps Required

### 1. Install Playwright Browsers

Run this command to install Chromium (and optionally other browsers):

```bash
npx playwright install chromium
```

Or install all browsers:
```bash
npx playwright install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory with your Supabase credentials:

```env
# Test Target
TEST_BASE_URL=https://content.hcbetamerjj.com/
TEST_ENV=staging

# Supabase Local Development
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres

# Test Execution
PLAYWRIGHT_BROWSERS_PATH=./playwright-browsers
TEST_TIMEOUT=30000
TEST_RETRIES=2

# Test Data
TEST_USER_EMAIL_PREFIX=test-qa
TEST_USER_PASSWORD=TestPassword123!
```

### 3. Run Database Migration

Open Supabase Studio at http://127.0.0.1:54323 and:

1. Go to SQL Editor
2. Copy the contents of `supabase/migrations/001_initial_schema.sql`
3. Paste and execute the SQL

Alternatively, if you have Supabase CLI configured:
```bash
supabase db reset
```

### 4. Verify Setup

Run the smoke test to verify everything is working:

```bash
npm test tests/auth/smoke.spec.ts
```

You should see:
- Test execution starting
- Browser launching
- Test running against https://content.hcbetamerjj.com/
- Test results in the terminal
- HTML report generated in `test-results/`

## 📁 Files Created

### Configuration Files
- `tests/playwright.config.ts` - Playwright test configuration
- `supabase/migrations/001_initial_schema.sql` - Database schema migration

### Database Files
- `lib/db/schema.ts` - TypeScript types and SQL schema
- `lib/db/client.ts` - Supabase client and database helper functions

### Test Infrastructure
- `tests/fixtures/test-data.ts` - Test data generation utilities
- `tests/fixtures/auth-helpers.ts` - Authentication flow helper functions
- `tests/setup/global-setup.ts` - Global test setup
- `tests/setup/global-teardown.ts` - Global test teardown
- `tests/setup/test-data-cleanup.ts` - Test data cleanup utilities
- `tests/auth/smoke.spec.ts` - Basic smoke test

### Utility Files
- `lib/utils/test-helpers.ts` - General test utility functions

## 🎯 Next Steps

Once Phase 0 is complete and verified:

1. **Phase 1**: Implement actual auth flow tests
   - Registration tests
   - Login tests
   - Logout tests
   - Validation tests

2. **Phase 2**: Build backend API
   - Test execution API
   - Results storage API
   - Test CRUD API

3. **Phase 3**: Create test management UI
   - Test list page
   - Test detail/edit page
   - Test execution interface

4. **Phase 4**: Build results dashboard
   - Results overview
   - Individual test run details
   - Artifact viewer

## 🐛 Troubleshooting

### "Cannot find module '@/lib/db/client'"

Make sure your `tsconfig.json` has path aliases configured. Check that it includes:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

### "Playwright browsers not found"

Run `npx playwright install chromium` to install browsers.

### "Supabase connection error"

1. Verify Supabase is running: `supabase status`
2. Check your `.env.local` file has correct credentials
3. Verify the database migration has been applied

### "Test timeout"

- Check that https://content.hcbetamerjj.com/ is accessible
- Verify the selectors in test files match the actual site structure
- Increase timeout in `playwright.config.ts` if needed
