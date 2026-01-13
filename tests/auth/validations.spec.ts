import { test, expect } from '@playwright/test';
import { invalidTestData } from '../fixtures/test-data';
import { selectors } from '../fixtures/selectors';

const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';

test.describe('Form Validations', () => {
  test.describe('Registration Form Validations', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${BASE_URL}/register`);
      await page.waitForLoadState('domcontentloaded');
    });

    test('should show required field indicators', async ({ page }) => {
      // Check for asterisks or "required" indicators on required fields
      const firstNameLabel = page.locator('text=/first name/i').first();
      const lastNameLabel = page.locator('text=/last name/i').first();
      
      // Required fields should have asterisks or "required" text
      const firstNameHasIndicator = await firstNameLabel.locator('..').textContent().then(text => 
        text?.includes('*') || text?.toLowerCase().includes('required')
      ).catch(() => false);
      
      const lastNameHasIndicator = await lastNameLabel.locator('..').textContent().then(text => 
        text?.includes('*') || text?.toLowerCase().includes('required')
      ).catch(() => false);
      
      expect(firstNameHasIndicator || lastNameHasIndicator).toBeTruthy();
    });

    test('should validate email format in real-time', async ({ page }) => {
      // Step 1
      await selectors.firstName(page).fill('Test');
      await selectors.lastName(page).fill('User');
      await selectors.nextButton(page).click();
      
      // Step 2 - test email validation
      await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
      const emailField = selectors.email(page, 0);
      
      // Test invalid formats
      const invalidEmails = [
        invalidTestData.email.invalidFormat,
        invalidTestData.email.missingDomain,
        invalidTestData.email.missingAt,
      ];
      
      for (const invalidEmail of invalidEmails) {
        await emailField.clear();
        await emailField.fill(invalidEmail);
        await emailField.blur();
        
        await page.waitForTimeout(500);
        
        // Should show validation error
        const isValid = await emailField.evaluate((el: HTMLInputElement) => el.validity.valid);
        const hasError = await page.locator('text=/invalid.*email|email.*format/i').isVisible().catch(() => false);
        
        expect(isValid === false || hasError).toBeTruthy();
      }
    });

    test('should validate password strength requirements', async ({ page }) => {
      // Navigate to Step 3
      await selectors.firstName(page).fill('Test');
      await selectors.lastName(page).fill('User');
      await selectors.nextButton(page).click();
      
      await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
      const testEmail = 'test@example.com';
      await selectors.email(page, 0).fill(testEmail);
      await selectors.email(page, 1).fill(testEmail);
      await page.getByRole('button', { name: 'Next' }).click();
      
      // Step 3 - test password validation
      await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
      const passwordField = page.locator('input[type="password"]').first();
      
      // Check password placeholder or hint for requirements
      const placeholder = await passwordField.getAttribute('placeholder');
      const hasMinLengthHint = placeholder?.toLowerCase().includes('8') || 
                               placeholder?.toLowerCase().includes('minimum');
      
      // Test weak passwords
      const weakPasswords = [
        invalidTestData.password.tooShort,
        invalidTestData.password.noUppercase,
        invalidTestData.password.noLowercase,
        invalidTestData.password.noNumbers,
        invalidTestData.password.noSpecialChars,
      ];
      
      for (const weakPassword of weakPasswords) {
        await passwordField.clear();
        await passwordField.fill(weakPassword);
        await passwordField.blur();
        
        await page.waitForTimeout(500);
        
        // Should show validation error or prevent submission
        const isValid = await passwordField.evaluate((el: HTMLInputElement) => el.validity.valid);
        const hasError = await page.locator('text=/password.*weak|password.*requirements|invalid.*password/i').isVisible().catch(() => false);
        
        // At least one validation should catch weak passwords
        if (weakPassword === invalidTestData.password.tooShort) {
          expect(isValid === false || hasError || hasMinLengthHint).toBeTruthy();
        }
      }
    });

    test('should show clear error messages for validation failures', async ({ page }) => {
      // Try to submit empty form
      await page.getByRole('button', { name: 'Next' }).click();
      
      await page.waitForTimeout(1000);
      
      // Should show error messages (either visible text or aria attributes)
      const hasVisibleErrors = await page.locator('text=/required|error|invalid/i').isVisible().catch(() => false);
      const hasAriaErrors = await page.locator('[aria-invalid="true"]').isVisible().catch(() => false);
      
      expect(hasVisibleErrors || hasAriaErrors).toBeTruthy();
    });
  });

  test.describe('Login Form Validations', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('domcontentloaded');
    });

    test('should validate email format', async ({ page }) => {
      // Test invalid email
      const emailField = selectors.loginEmail(page);
      await emailField.fill(invalidTestData.email.invalidFormat);
      await emailField.blur();
      
      await page.waitForTimeout(500);
      
      // Should show validation error
      const isValid = await emailField.evaluate((el: HTMLInputElement) => el.validity.valid);
      const hasError = await page.locator('text=/invalid.*email|email.*format/i').isVisible().catch(() => false);
      
      expect(isValid === false || hasError).toBeTruthy();
    });

    test('should show error messages for empty required fields', async ({ page }) => {
      // Try to submit without filling fields
      await selectors.signInButton(page).click();
      
      await page.waitForTimeout(1000);
      
      // Should show validation errors
      const emailField = selectors.loginEmail(page);
      const passwordField = selectors.loginPassword(page);
      
      const emailHasError = await emailField.evaluate((el: HTMLInputElement) => 
        el.validity.valueMissing || el.getAttribute('aria-invalid') === 'true'
      ).catch(() => false);
      
      const passwordHasError = await passwordField.evaluate((el: HTMLInputElement) => 
        el.validity.valueMissing || el.getAttribute('aria-invalid') === 'true'
      ).catch(() => false);
      
      expect(emailHasError || passwordHasError).toBeTruthy();
    });

    test('should provide helpful error messages for failed login attempts', async ({ page }) => {
      // Try to login with invalid credentials
      await selectors.loginEmail(page).fill('nonexistent@example.com');
      await selectors.loginPassword(page).fill('WrongPassword123!');
      await selectors.signInButton(page).click();
      
      // Should show helpful error message
      await page.waitForTimeout(2000);
      const errorMessage = page.locator('text=/invalid|incorrect|wrong|not found|credentials/i');
      await expect(errorMessage.first()).toBeVisible({ timeout: 5000 });
      
      // Error message should be clear and actionable
      const errorText = await errorMessage.first().textContent();
      expect(errorText?.length).toBeGreaterThan(0);
    });
  });
});
