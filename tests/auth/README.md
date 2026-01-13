# Auth Flow Tests

This directory contains all authentication flow tests for the MerjjFlow platform.

## Test Files

### `smoke.spec.ts`
Basic smoke tests to verify the site is accessible and basic elements load.

### `registration.spec.ts`
Tests for user registration flow:
- ✅ Successful registration with valid data
- ✅ Error when email already exists
- ✅ Error when required fields are missing
- ✅ Error when email format is invalid
- ✅ Error when emails do not match
- ✅ Error when password is too short
- ✅ Error when passwords do not match
- ✅ Requirement to accept terms and conditions

### `login.spec.ts`
Tests for user login flow:
- ✅ Successful login with valid credentials
- ✅ Error when password is incorrect
- ✅ Error when email does not exist
- ✅ Error when email field is empty
- ✅ Error when password field is empty
- ✅ Error when email format is invalid
- ✅ Navigation to registration page
- ✅ Forgot password link availability

### `logout.spec.ts`
Tests for user logout flow:
- ✅ Successful logout
- ✅ Redirect to home/login page after logout
- ✅ Session cleared after logout
- ✅ Protected pages require login after logout

### `validations.spec.ts`
Tests for form validation:
- ✅ Required field indicators
- ✅ Email format validation (real-time)
- ✅ Password strength requirements
- ✅ Clear error messages
- ✅ Login form validations

## Running Tests

### Run all auth tests
```bash
npm run test:auth
```

### Run specific test file
```bash
npx playwright test tests/auth/registration.spec.ts
npx playwright test tests/auth/login.spec.ts
npx playwright test tests/auth/logout.spec.ts
npx playwright test tests/auth/validations.spec.ts
```

### Run in UI mode
```bash
npm run test:ui tests/auth
```

### Run in debug mode
```bash
npm run test:debug tests/auth/registration.spec.ts
```

## Test Data Strategy

Tests use unique email addresses generated with timestamps to avoid conflicts:
- Format: `test-qa-{timestamp}-{random}@example.com`
- Passwords: Configurable via `TEST_USER_PASSWORD` env variable
- Default password: `TestPassword123!`

## Notes

- Tests are designed to be independent and can run in parallel
- Each test cleans up after itself (or uses unique data)
- Tests use role-based selectors for better reliability
- Multi-step registration form is handled step-by-step
- Error messages are checked for user-friendly feedback
