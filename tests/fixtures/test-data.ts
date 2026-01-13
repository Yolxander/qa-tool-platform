/**
 * Test Data Utilities
 * 
 * Generates unique test data to avoid conflicts and flaky tests
 */

/**
 * Generate a unique test email address
 * Uses timestamp to ensure uniqueness
 */
export function generateTestEmail(prefix: string = 'test-qa'): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `${prefix}-${timestamp}-${random}@example.com`;
}

/**
 * Generate a test password
 * Defaults to a strong password that meets most requirements
 */
export function generateTestPassword(): string {
  return process.env.TEST_USER_PASSWORD || 'TestPassword123!';
}

/**
 * Get test credentials from environment or generate defaults
 */
export function getTestCredentials() {
  const emailPrefix = process.env.TEST_USER_EMAIL_PREFIX || 'test-qa';
  return {
    email: generateTestEmail(emailPrefix),
    password: generateTestPassword(),
  };
}

/**
 * Generate a unique username
 */
export function generateTestUsername(prefix: string = 'testuser'): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Generate test data for registration
 */
export function generateRegistrationData() {
  const email = generateTestEmail();
  const password = generateTestPassword();
  return {
    email,
    password,
    confirmPassword: password,
    // Add other registration fields as needed
  };
}

/**
 * Generate invalid test data for validation testing
 */
export const invalidTestData = {
  email: {
    empty: '',
    invalidFormat: 'not-an-email',
    missingDomain: 'test@',
    missingAt: 'testexample.com',
  },
  password: {
    empty: '',
    tooShort: '123',
    noUppercase: 'testpassword123!',
    noLowercase: 'TESTPASSWORD123!',
    noNumbers: 'TestPassword!',
    noSpecialChars: 'TestPassword123',
  },
};
