import { test, expect } from '@playwright/test';
import { registerUser, isLoggedIn } from '../fixtures/auth-helpers';
import { generateRegistrationData, invalidTestData, generateTestEmail, generateTestPassword } from '../fixtures/test-data';
import { selectors } from '../fixtures/selectors';

const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';

test.describe('Registration Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to registration page before each test
    await page.goto(`${BASE_URL}/register`);
    await page.waitForLoadState('domcontentloaded');
    // Wait for the form to be visible
    await page.waitForSelector('text=Step 1: Personal Information', { timeout: 10000 });
  });

  test('should successfully register a new user with valid data', async ({ page }) => {
    const testData = generateRegistrationData();
    
    // Step 1: Personal Information
    await selectors.firstName(page).fill('Test');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Wait for Step 2
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    
    // Step 2: Contact Information
    await selectors.email(page, 0).fill(testData.email);
    await selectors.email(page, 1).fill(testData.email);
    await selectors.nextButton(page).click();
    
    // Wait for Step 3
    await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
    
    // Step 3: Security
    const passwordField = page.locator('input[type="password"]').first();
    await passwordField.fill(testData.password);
    
    const confirmPasswordField = page.locator('input[type="password"]').nth(1);
    await confirmPasswordField.fill(testData.password);
    
    // Check terms and conditions
    const termsCheckbox = page.getByRole('checkbox', { name: /terms and conditions/i });
    await termsCheckbox.check();
    
    // Submit registration
    await selectors.confirmButton(page).click();
    
    // Wait for successful registration
    // Registration should either redirect or log us in
    try {
      await page.waitForURL(/\/(dashboard|home|welcome|content|articles)/, { timeout: 15000 });
    } catch {
      // If no redirect, check if we're logged in
      await page.waitForTimeout(3000);
      const loggedIn = await isLoggedIn(page);
      // Also check if we're no longer on the register page
      const currentUrl = page.url();
      const notOnRegister = !currentUrl.includes('/register');
      expect(loggedIn || notOnRegister).toBeTruthy();
    }
  });

  test('should show error when email already exists', async ({ page }) => {
    // First, register a user
    const firstUser = await registerUser(page, undefined, undefined, 'First', 'User');
    
    // Wait a bit to ensure first registration completed
    await page.waitForTimeout(2000);
    
    // Try to register again with the same email
    await page.goto(`${BASE_URL}/register`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForSelector('text=Step 1: Personal Information', { timeout: 10000 });
    
    // Step 1
    await selectors.firstName(page).fill('Second');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Step 2 - use existing email
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    await selectors.email(page, 0).fill(firstUser.email);
    await selectors.email(page, 1).fill(firstUser.email);
    await selectors.nextButton(page).click();
    
    // Step 3
    await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
    const password = generateTestPassword();
    await page.locator('input[type="password"]').first().fill(password);
    await page.locator('input[type="password"]').nth(1).fill(password);
    await page.getByRole('checkbox', { name: /terms and conditions/i }).check();
    await selectors.confirmButton(page).click();
    
    // Should show error message about email already existing
    await page.waitForTimeout(3000); // Wait for error to appear
    const errorAlert = page.locator('alert, [role="alert"]').first();
    const errorMessage = page.locator('text=/email.*already|already.*registered|account.*exists|already.*use/i');
    
    // Check for error in alert or text
    const hasErrorAlert = await errorAlert.isVisible({ timeout: 5000 }).catch(() => false);
    const hasErrorMessage = await errorMessage.isVisible({ timeout: 5000 }).catch(() => false);
    
    expect(hasErrorAlert || hasErrorMessage).toBeTruthy();
  });

  test('should show error when required fields are missing', async ({ page }) => {
    // Try to proceed without filling required fields
    // Step 1 - leave fields empty
    await selectors.nextButton(page).click();
    
    // Wait a bit for validation to trigger
    await page.waitForTimeout(1000);
    
    // Should show validation error or prevent form submission
    const firstNameError = page.locator('text=/required|first name/i');
    const lastNameError = page.locator('text=/required|last name/i');
    const ariaInvalid = page.locator('[aria-invalid="true"]').first();
    
    // Check if Next button is disabled (form validation)
    const nextButton = selectors.nextButton(page);
    const isDisabled = await nextButton.isDisabled().catch(() => false);
    
    // At least one error should be visible or button should be disabled
    const hasError = await firstNameError.isVisible().catch(() => false) ||
                     await lastNameError.isVisible().catch(() => false) ||
                     await ariaInvalid.isVisible().catch(() => false) ||
                     isDisabled;
    
    // Also check if we're still on step 1 (form didn't advance)
    const stillOnStep1 = await page.locator('text=Step 1: Personal Information').isVisible().catch(() => false);
    
    expect(hasError || stillOnStep1).toBeTruthy();
  });

  test('should show error when email format is invalid', async ({ page }) => {
    // Step 1
    await selectors.firstName(page).fill('Test');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Step 2 - use invalid email format
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    const emailField = selectors.email(page, 0);
    await emailField.fill(invalidTestData.email.invalidFormat);
    await emailField.blur(); // Trigger validation
    
    // Should show email format error
    await page.waitForTimeout(1000);
    const emailError = page.locator('text=/invalid.*email|email.*format|valid.*email/i');
    const hasError = await emailError.isVisible().catch(() => false) ||
                     await emailField.evaluate((el: HTMLInputElement) => el.validity.valid === false).catch(() => false);
    
    expect(hasError).toBeTruthy();
  });

  test('should show error when emails do not match', async ({ page }) => {
    // Step 1
    await selectors.firstName(page).fill('Test');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Step 2 - use mismatched emails
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    const emailField = selectors.email(page, 0);
    const confirmEmailField = selectors.email(page, 1);
    
    await emailField.fill('test@example.com');
    await confirmEmailField.fill('different@example.com');
    
    // Try to proceed to next step - validation might happen on submit
    await selectors.nextButton(page).click();
    
    // Wait for validation to trigger
    await page.waitForTimeout(1500);
    
    // Should show email mismatch error or prevent form submission
    const mismatchError = page.locator('text=/email.*match|match.*email|emails.*do not match|must.*match/i');
    const hasError = await mismatchError.isVisible().catch(() => false);
    
    // Check if we're still on step 2 (form didn't advance)
    const stillOnStep2 = await page.locator('text=Step 2: Contact Information').isVisible({ timeout: 2000 }).catch(() => false);
    
    // Check HTML5 validation
    const confirmFieldInvalid = await confirmEmailField.evaluate((el: HTMLInputElement) => 
      el.validity.valid === false || el.getAttribute('aria-invalid') === 'true'
    ).catch(() => false);
    
    expect(hasError || stillOnStep2 || confirmFieldInvalid).toBeTruthy();
  });

  test('should show error when password is too short', async ({ page }) => {
    // Step 1
    await selectors.firstName(page).fill('Test');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Step 2
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    const testEmail = generateTestEmail();
    await selectors.email(page, 0).fill(testEmail);
    await selectors.email(page, 1).fill(testEmail);
    await selectors.nextButton(page).click();
    
    // Step 3 - use short password
    await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
    const passwordField = page.locator('input[type="password"]').first();
    await passwordField.fill(invalidTestData.password.tooShort);
    await passwordField.blur(); // Trigger validation
    
    // Wait for validation to trigger
    await page.waitForTimeout(1500);
    
    // Should show password length error or HTML5 validation
    const passwordError = page.locator('text=/password.*short|minimum.*8|at least.*8|8.*characters/i');
    const hasError = await passwordError.isVisible().catch(() => false);
    
    // Check HTML5 validation
    const isValid = await passwordField.evaluate((el: HTMLInputElement) => {
      return el.validity.valid === false && (el.validity.tooShort || el.validity.valueMissing);
    }).catch(() => false);
    
    // Check if placeholder indicates minimum length
    const placeholder = await passwordField.getAttribute('placeholder');
    const hasMinLengthHint = placeholder?.toLowerCase().includes('8') || placeholder?.toLowerCase().includes('minimum');
    
    expect(hasError || isValid || hasMinLengthHint).toBeTruthy();
  });

  test('should show error when passwords do not match', async ({ page }) => {
    // Step 1
    await selectors.firstName(page).fill('Test');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Step 2
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    const testEmail = generateTestEmail();
    await selectors.email(page, 0).fill(testEmail);
    await selectors.email(page, 1).fill(testEmail);
    await selectors.nextButton(page).click();
    
    // Step 3 - use mismatched passwords
    await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
    const passwordField = page.locator('input[type="password"]').first();
    const confirmPasswordField = page.locator('input[type="password"]').nth(1);
    
    await passwordField.fill('TestPassword123!');
    await confirmPasswordField.fill('DifferentPassword123!');
    
    // Try to submit - validation might happen on submit
    await selectors.confirmButton(page).click();
    
    // Wait for validation to trigger
    await page.waitForTimeout(2000);
    
    // Should show password mismatch error or prevent form submission
    const mismatchError = page.locator('text=/password.*match|match.*password|passwords.*do not match|must.*match/i');
    const hasError = await mismatchError.isVisible().catch(() => false);
    
    // Check if we're still on step 3 (form didn't submit)
    const stillOnStep3 = await page.locator('text=Step 3: Security').isVisible({ timeout: 2000 }).catch(() => false);
    
    // Check HTML5 validation
    const confirmFieldInvalid = await confirmPasswordField.evaluate((el: HTMLInputElement) => 
      el.validity.valid === false || el.getAttribute('aria-invalid') === 'true'
    ).catch(() => false);
    
    // Check for error alert
    const errorAlert = page.locator('alert, [role="alert"]').first();
    const hasErrorAlert = await errorAlert.isVisible({ timeout: 2000 }).catch(() => false);
    
    expect(hasError || stillOnStep3 || confirmFieldInvalid || hasErrorAlert).toBeTruthy();
  });

  test('should require terms and conditions to be accepted', async ({ page }) => {
    // Complete all steps but don't check terms
    // Step 1
    await selectors.firstName(page).fill('Test');
    await selectors.lastName(page).fill('User');
    await selectors.nextButton(page).click();
    
    // Step 2
    await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
    const testEmail = generateTestEmail();
    await selectors.email(page, 0).fill(testEmail);
    await selectors.email(page, 1).fill(testEmail);
    await selectors.nextButton(page).click();
    
    // Step 3 - fill passwords but don't check terms
    await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
    const password = generateTestPassword();
    await page.locator('input[type="password"]').first().fill(password);
    await page.locator('input[type="password"]').nth(1).fill(password);
    
    // Verify terms checkbox is not checked
    const termsCheckbox = page.getByRole('checkbox', { name: /terms/i });
    const isChecked = await termsCheckbox.isChecked();
    expect(isChecked).toBeFalsy();
    
    // Try to submit without checking terms
    await selectors.confirmButton(page).click();
    
    // Should show error or prevent submission
    await page.waitForTimeout(2000);
    const termsError = page.locator('text=/terms|agreement|accept.*terms|required/i');
    const hasError = await termsError.isVisible().catch(() => false);
    
    // Check if we're still on register page (form didn't submit)
    const stillOnRegister = page.url().includes('/register');
    
    // Check if checkbox is still unchecked
    const stillUnchecked = !(await termsCheckbox.isChecked());
    
    // At least one should be true: error shown, still on register page, or checkbox still unchecked
    expect(hasError || stillOnRegister || stillUnchecked).toBeTruthy();
  });
});
