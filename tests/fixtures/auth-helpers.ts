import { Page, expect } from '@playwright/test';
import { generateTestEmail, generateTestPassword } from './test-data';

/**
 * Auth Flow Helper Functions
 * 
 * Reusable functions for authentication flows in tests
 */

/**
 * Register a new user
 * @param page - Playwright page object
 * @param email - Email address (optional, will generate if not provided)
 * @param password - Password (optional, will generate if not provided)
 * @param firstName - First name (optional, defaults to "Test")
 * @param lastName - Last name (optional, defaults to "User")
 * @returns Object with email and password used
 */
export async function registerUser(
  page: Page,
  email?: string,
  password?: string,
  firstName: string = 'Test',
  lastName: string = 'User'
): Promise<{ email: string; password: string }> {
  const testEmail = email || generateTestEmail();
  const testPassword = password || generateTestPassword();

  const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';
  
  // Navigate to registration page
  await page.goto(`${BASE_URL}/register`);
  await page.waitForLoadState('networkidle');
  
  // Step 1: Personal Information
  // Fill in first name
  const firstNameField = page.getByRole('textbox', { name: /first name/i }).first();
  await firstNameField.fill(firstName);
  
  // Fill in last name
  const lastNameField = page.getByRole('textbox', { name: /last name/i }).first();
  await lastNameField.fill(lastName);
  
  // Click Next button
  await page.getByRole('button', { name: 'Next' }).click();
  
  // Wait for next step (Step 2: Account Details - email and password)
  // Note: The form appears to be multi-step, so we need to wait for the next step
  await page.waitForTimeout(1000); // Wait for form transition
  
  // Look for email and password fields in the next step
  // These might appear after clicking Next
  const emailField = page.getByRole('textbox', { name: /email/i }).first();
  if (await emailField.isVisible({ timeout: 5000 })) {
    await emailField.fill(testEmail);
  } else {
    // Try alternative selector
    await page.locator('input[type="email"]').fill(testEmail);
  }
  
  const passwordField = page.getByRole('textbox', { name: /password/i }).or(
    page.locator('input[type="password"]')
  ).first();
  if (await passwordField.isVisible({ timeout: 5000 })) {
    await passwordField.fill(testPassword);
  }
  
  // Submit the form (look for Submit, Create Account, or final Next button)
  const submitButton = page.getByRole('button', { name: /submit|create account|sign up|next/i }).last();
  await submitButton.click();
  
  // Wait for successful registration
  // This might redirect to a dashboard or show a success message
  await page.waitForURL(/\/(dashboard|home|welcome)/, { timeout: 15000 }).catch(() => {
    // If no redirect, check for success message or user menu
    return page.waitForSelector('text=/success|welcome|registered|dashboard/i', { timeout: 5000 });
  });

  return { email: testEmail, password: testPassword };
}

/**
 * Login with credentials
 * @param page - Playwright page object
 * @param email - Email address
 * @param password - Password
 */
export async function loginUser(page: Page, email: string, password: string): Promise<void> {
  const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';
  
  // Navigate to login page
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('networkidle');
  
  // Fill in login form using role-based selectors
  const emailField = page.getByRole('textbox', { name: /email/i }).first();
  await emailField.fill(email);
  
  const passwordField = page.getByRole('textbox', { name: /password/i }).or(
    page.locator('input[type="password"]')
  ).first();
  await passwordField.fill(password);
  
  // Submit the form
  await page.getByRole('button', { name: 'Sign In' }).click();
  
  // Wait for successful login
  await page.waitForURL(/\/(dashboard|home)/, { timeout: 15000 }).catch(() => {
    // If no redirect, check for user menu or logged-in indicator
    return page.waitForSelector('[data-testid="user-menu"], [aria-label*="user"], .user-menu, text=/logout|sign out/i', { timeout: 5000 });
  });
}

/**
 * Logout the current user
 * @param page - Playwright page object
 */
export async function logoutUser(page: Page): Promise<void> {
  const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';
  
  // Find and click logout button
  // Common patterns: user menu -> logout, or direct logout button
  const userMenu = page.locator('[data-testid="user-menu"], [aria-label*="user"], .user-menu').first();
  
  if (await userMenu.isVisible({ timeout: 2000 })) {
    await userMenu.click();
    await page.getByRole('button', { name: /log out|sign out/i }).click();
  } else {
    // Try direct logout button or link
    const logoutButton = page.getByRole('button', { name: /log out|sign out/i }).or(
      page.getByRole('link', { name: /log out|sign out/i })
    ).first();
    if (await logoutButton.isVisible({ timeout: 2000 })) {
      await logoutButton.click();
    } else {
      // Fallback: try text-based selector
      await page.click('text=/log out|sign out/i');
    }
  }
  
  // Wait for logout to complete (redirect to home or login page)
  await page.waitForURL(new RegExp(`(${BASE_URL}/login|${BASE_URL}/|${BASE_URL}$)`), { timeout: 10000 });
}

/**
 * Check if user is logged in
 * @param page - Playwright page object
 * @returns true if user appears to be logged in
 */
export async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    // Check for logged-in indicators
    const loggedInIndicator = await page
      .locator('[data-testid="user-menu"], [aria-label*="user"], .user-menu, text=/logout|sign out/i')
      .first()
      .isVisible({ timeout: 2000 });
    return loggedInIndicator;
  } catch {
    return false;
  }
}

/**
 * Get authentication state (for saving/restoring sessions)
 * @param page - Playwright page object
 * @returns Auth state object
 */
export async function getAuthState(page: Page): Promise<{ cookies: any[]; localStorage: Record<string, string> }> {
  const cookies = await page.context().cookies();
  const localStorage = await page.evaluate(() => {
    const storage: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) {
        storage[key] = window.localStorage.getItem(key) || '';
      }
    }
    return storage;
  });
  
  return { cookies, localStorage };
}

/**
 * Restore authentication state
 * @param page - Playwright page object
 * @param authState - Auth state object from getAuthState
 */
export async function restoreAuthState(
  page: Page,
  authState: { cookies: any[]; localStorage: Record<string, string> }
): Promise<void> {
  await page.context().addCookies(authState.cookies);
  await page.goto('/');
  await page.evaluate((storage) => {
    Object.entries(storage).forEach(([key, value]) => {
      window.localStorage.setItem(key, value);
    });
  }, authState.localStorage);
}
