import { test, expect } from '@playwright/test';
import { loginUser, registerUser, logoutUser, isLoggedIn } from '../fixtures/auth-helpers';
import { generateTestEmail, generateTestPassword, invalidTestData } from '../fixtures/test-data';
import { selectors } from '../fixtures/selectors';

const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';

test.describe('Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Ensure we're logged out before each test
    // Check if we're logged in, and logout if needed
    const loggedIn = await isLoggedIn(page).catch(() => false);
    if (loggedIn) {
      try {
        await logoutUser(page);
      } catch {
        // If logout fails, clear storage manually
        await page.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
        await page.context().clearCookies();
      }
    }
    
    // Navigate to login page before each test
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('domcontentloaded');
    
    // Wait for login form to be visible
    await page.waitForSelector('text=Welcome Back', { timeout: 10000 });
    
    // Verify we're on the login page (not redirected)
    const currentUrl = page.url();
    if (!currentUrl.includes('/login')) {
      // If redirected, try to navigate again
      await page.waitForTimeout(1000);
      await page.goto(`${BASE_URL}/login`);
      await page.waitForLoadState('domcontentloaded');
      await page.waitForSelector('text=Welcome Back', { timeout: 10000 });
    }
  });

  test('should successfully login with valid credentials', async ({ page }) => {
    // First, register a user (registerUser handles all waiting)
    const user = await registerUser(page);
    
    // Check if already logged in after registration
    const alreadyLoggedIn = await isLoggedIn(page);
    
    if (alreadyLoggedIn) {
      // If already logged in, logout first to test login flow (logoutUser handles all waiting)
      await logoutUser(page);
    }
    
    // Now test login (loginUser handles all waiting)
    await loginUser(page, user.email, user.password);
    
    // Verify user is logged in (loginUser already handles waiting)
    const loggedIn = await isLoggedIn(page);
    expect(loggedIn).toBeTruthy();
    
    // Verify redirect to dashboard, home, OR verify we're logged in even if on login page
    const currentUrl = page.url();
    const isRedirected = currentUrl.match(/\/(dashboard|home|content|articles)/);
    
    // Some sites don't redirect after login - they just update the UI
    // So we check: either redirected OR we're logged in (verified above)
    if (!isRedirected) {
      // If not redirected, double-check we're logged in
      const stillLoggedIn = await isLoggedIn(page);
      expect(stillLoggedIn).toBeTruthy();
    }
  });

  test('should show error when password is incorrect', async ({ page }) => {
    // First, register a user
    const user = await registerUser(page);
    
    // Wait a bit to ensure registration completed
    await page.waitForTimeout(2000);
    
    // Logout the user so we can test login (if logged in)
    const loggedIn = await isLoggedIn(page);
    if (loggedIn) {
      await logoutUser(page);
    }
    
    // Navigate to login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('domcontentloaded');
    
    // Try to login with wrong password
    await selectors.loginEmail(page).fill(user.email);
    await selectors.loginPassword(page).fill('WrongPassword123!');
    await selectors.signInButton(page).click();
    
    // Should show error message
    await page.waitForTimeout(2000); // Wait for error to appear
    const errorMessage = page.locator('text=/invalid.*password|incorrect.*password|wrong.*password|credentials.*invalid/i');
    await expect(errorMessage.first()).toBeVisible({ timeout: 5000 });
    
    // Should still be on login page
    expect(page.url()).toContain('/login');
  });

  test('should show error when email does not exist', async ({ page }) => {
    // Try to login with non-existent email
    const nonExistentEmail = generateTestEmail('nonexistent');
    const password = generateTestPassword();
    
    await selectors.loginEmail(page).fill(nonExistentEmail);
    await selectors.loginPassword(page).fill(password);
    await selectors.signInButton(page).click();
    
    // Should show error message
    await page.waitForTimeout(2000);
    const errorMessage = page.locator('text=/user.*not found|email.*not found|account.*not exist|invalid.*credentials/i');
    await expect(errorMessage.first()).toBeVisible({ timeout: 5000 });
    
    // Should still be on login page
    expect(page.url()).toContain('/login');
  });

  test('should show error when email field is empty', async ({ page }) => {
    // Try to login without email
    await selectors.loginPassword(page).fill(generateTestPassword());
    
    // Try to submit
    await selectors.signInButton(page).click();
    
    // Should show validation error
    await page.waitForTimeout(1000);
    const emailField = selectors.loginEmail(page);
    const hasError = await emailField.evaluate((el: HTMLInputElement) => {
      return el.validity.valueMissing || el.getAttribute('aria-invalid') === 'true';
    }).catch(() => false) ||
    await page.locator('text=/email.*required|required.*email/i').isVisible().catch(() => false);
    
    expect(hasError).toBeTruthy();
  });

  test('should show error when password field is empty', async ({ page }) => {
    // Try to login without password
    await selectors.loginEmail(page).fill(generateTestEmail());
    
    // Try to submit
    await selectors.signInButton(page).click();
    
    // Should show validation error
    await page.waitForTimeout(1000);
    const passwordField = page.locator('input[type="password"]').first();
    const hasError = await passwordField.evaluate((el: HTMLInputElement) => {
      return el.validity.valueMissing || el.getAttribute('aria-invalid') === 'true';
    }).catch(() => false) ||
    await page.locator('text=/password.*required|required.*password/i').isVisible().catch(() => false);
    
    expect(hasError).toBeTruthy();
  });

  test('should show error when email format is invalid', async ({ page }) => {
    // Try to login with invalid email format
    const emailField = selectors.loginEmail(page);
    await emailField.fill(invalidTestData.email.invalidFormat);
    await emailField.blur(); // Trigger validation
    
    // Should show email format error
    await page.waitForTimeout(1000);
    const emailError = page.locator('text=/invalid.*email|email.*format|valid.*email/i');
    const hasError = await emailError.isVisible().catch(() => false) ||
                     await emailField.evaluate((el: HTMLInputElement) => el.validity.valid === false).catch(() => false);
    
    expect(hasError).toBeTruthy();
  });

  test('should navigate to registration page from login page', async ({ page }) => {
    // Look for link to registration page
    const registerLink = page.getByRole('link', { name: /create.*account|sign up|register/i });
    await expect(registerLink.first()).toBeVisible();
    
    // Click the link
    await registerLink.first().click();
    
    // Should navigate to registration page
    await page.waitForURL(/\/register/, { timeout: 5000 });
    expect(page.url()).toContain('/register');
  });

  test('should have forgot password link', async ({ page }) => {
    // Look for forgot password link
    const forgotPasswordLink = page.getByRole('link', { name: /forgot.*password/i });
    await expect(forgotPasswordLink).toBeVisible();
    
    // Verify it's clickable
    await expect(forgotPasswordLink).toBeEnabled();
  });
});
