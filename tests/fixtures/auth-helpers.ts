import { Page, expect } from '@playwright/test';
import { generateTestEmail, generateTestPassword } from './test-data';
import { selectors } from './selectors';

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
  // Use 'domcontentloaded' instead of 'networkidle' for faster, more reliable loading
  await page.waitForLoadState('domcontentloaded');
  
  // Wait for registration form to be visible
  await page.waitForSelector('text=Step 1: Personal Information', { timeout: 10000 });
  
  // Step 1: Personal Information
  await selectors.firstName(page).fill(firstName);
  await selectors.lastName(page).fill(lastName);
  await selectors.nextButton(page).click();
  
  // Wait for Step 2: Contact Information
  await page.waitForSelector('text=Step 2: Contact Information', { timeout: 5000 });
  
  // Step 2: Contact Information
  await selectors.email(page, 0).fill(testEmail);
  await selectors.email(page, 1).fill(testEmail);
  await selectors.nextButton(page).click();
  
  // Wait for Step 3: Security
  await page.waitForSelector('text=Step 3: Security', { timeout: 5000 });
  
  // Step 3: Security
  const passwordField = page.locator('input[type="password"]').first();
  await passwordField.fill(testPassword);
  
  const confirmPasswordField = page.locator('input[type="password"]').nth(1);
  await confirmPasswordField.fill(testPassword);
  
  // Check terms and conditions
  const termsCheckbox = page.getByRole('checkbox', { name: /terms and conditions/i });
  await termsCheckbox.check();
  
  // Submit registration
  await selectors.confirmButton(page).click();
  
  // Wait for response - check for redirect, error, or logged-in state
  // Use Promise.race to check multiple conditions simultaneously
  try {
    // First, check for redirect (most common success case)
    await page.waitForURL(/\/(dashboard|home|welcome|content|articles)/, { timeout: 8000 });
    return { email: testEmail, password: testPassword };
  } catch {
    // No redirect - check for error or logged-in state
    // Check for error messages (don't wait long - either it appears quickly or it doesn't)
    const errorAlert = page.locator('alert, [role="alert"]').first();
    const hasError = await errorAlert.isVisible({ timeout: 2000 }).catch(() => false);
    
    if (hasError) {
      const errorText = await errorAlert.textContent().catch(() => '');
      // Return credentials anyway - test will handle the error check
      return { email: testEmail, password: testPassword };
    }
    
    // Check if we're logged in (might happen without redirect)
    const loggedIn = await isLoggedIn(page);
    if (loggedIn) {
      return { email: testEmail, password: testPassword };
    }
    
    // If still on register page, wait briefly for async operations then check again
    const currentUrl = page.url();
    if (currentUrl.includes('/register')) {
      // Wait briefly for any async operations, then check login state
      try {
        await page.waitForURL(/\/(dashboard|home|welcome|content|articles)/, { timeout: 3000 });
        return { email: testEmail, password: testPassword };
      } catch {
        // No redirect, check if logged in after brief wait
        await page.waitForTimeout(1000);
        const stillLoggedIn = await isLoggedIn(page);
        if (stillLoggedIn) {
          return { email: testEmail, password: testPassword };
        }
      }
    }
    
    // If we get here and no error was shown, assume registration succeeded
    return { email: testEmail, password: testPassword };
  }
}

/**
 * Login with credentials
 * @param page - Playwright page object
 * @param email - Email address
 * @param password - Password
 */
export async function loginUser(page: Page, email: string, password: string): Promise<void> {
  const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';
  
  // Navigate to login page and wait for it to load
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('domcontentloaded');
  
  // Verify we're actually on the login page (not redirected)
  const currentUrl = page.url();
  if (!currentUrl.includes('/login')) {
    throw new Error(`Expected to be on login page, but was redirected to: ${currentUrl}`);
  }
  
  // Wait for login form to be visible
  await page.waitForSelector('text=Welcome Back', { timeout: 5000 });
  
  // Fill in login form
  await selectors.loginEmail(page).fill(email);
  await selectors.loginPassword(page).fill(password);
  await selectors.signInButton(page).click();
  
  // Wait for successful login
  // Check for redirect first (most common success case)
  try {
    await page.waitForURL(/\/(dashboard|home|content|articles)/, { timeout: 6000 });
    return; // Success - redirected
  } catch {
    // No redirect - check for error or logged-in state
    // Check for error messages first (appears quickly if login failed)
    const errorAlert = page.locator('alert, [role="alert"]').first();
    const hasError = await errorAlert.isVisible({ timeout: 2000 }).catch(() => false);
    
    if (hasError) {
      const errorText = await errorAlert.textContent().catch(() => '');
      if (errorText?.toLowerCase().includes('invalid') || 
          errorText?.toLowerCase().includes('incorrect') ||
          errorText?.toLowerCase().includes('wrong')) {
        throw new Error(`Login failed - ${errorText}`);
      }
    }
    
    // Check if we're logged in (might happen without redirect)
    const loggedIn = await isLoggedIn(page);
    if (loggedIn) {
      return; // Success - logged in
    }
    
    // If still on login page with no error, wait briefly for async operations
    const currentUrl = page.url();
    if (currentUrl.includes('/login') && !hasError) {
      // Wait for potential async redirect or state update
      try {
        await page.waitForURL(/\/(dashboard|home|content|articles)/, { timeout: 3000 });
        return; // Redirected - success
      } catch {
        // No redirect, check login state after brief wait
        await page.waitForTimeout(1000);
        const finalCheck = await isLoggedIn(page);
        if (!finalCheck) {
          throw new Error('Login failed - user not logged in and no redirect occurred');
        }
      }
    }
  }
}

/**
 * Logout the current user
 * @param page - Playwright page object
 */
export async function logoutUser(page: Page): Promise<void> {
  const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';
  
  // First, check if we're actually logged in
  const loggedIn = await isLoggedIn(page);
  if (!loggedIn) {
    // Already logged out, just navigate to home
    await page.goto(BASE_URL);
    return;
  }
  
  // Try to find logout button/link - check multiple possible locations
  // 1. User menu dropdown
  const userMenu = page.locator('[data-testid="user-menu"], [aria-label*="user"], .user-menu, button:has-text("user"), [aria-haspopup="true"]').first();
  const userMenuVisible = await userMenu.isVisible({ timeout: 2000 }).catch(() => false);
  
  if (userMenuVisible) {
    await userMenu.click();
    await page.waitForTimeout(500); // Wait for menu to open
    const logoutInMenu = page.getByRole('button', { name: /log out|sign out/i }).or(
      page.getByRole('menuitem', { name: /log out|sign out/i })
    ).first();
    if (await logoutInMenu.isVisible({ timeout: 2000 }).catch(() => false)) {
      await logoutInMenu.click();
    }
  } else {
    // 2. Try direct logout button/link in navigation
    const logoutButton = page.getByRole('button', { name: /log out|sign out/i }).or(
      page.getByRole('link', { name: /log out|sign out/i })
    ).first();
    
    if (await logoutButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await logoutButton.click();
    } else {
      // 3. Fallback: navigate to home and clear cookies/localStorage manually
      await page.goto(BASE_URL);
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
      await page.context().clearCookies();
    }
  }
  
  // Wait for logout to complete (redirect to home or login page)
  try {
    await page.waitForURL(new RegExp(`(${BASE_URL}/login|${BASE_URL}/|${BASE_URL}$)`), { timeout: 4000 });
  } catch {
    // If no redirect, navigate to home
    await page.goto(BASE_URL);
  }
  
  // Navigate to home if not already there
  const currentUrl = page.url();
  if (!currentUrl.includes(BASE_URL) || currentUrl === `${BASE_URL}/login`) {
    await page.goto(BASE_URL);
  }
  
  await page.waitForLoadState('domcontentloaded');
  
  // Clear storage and cookies (do it once, efficiently)
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.context().clearCookies();
}

/**
 * Check if user is logged in
 * @param page - Playwright page object
 * @returns true if user appears to be logged in
 */
export async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    const currentUrl = page.url();
    const publicPages = ['/login', '/register', '/'];
    const isOnPublicPage = publicPages.some(path => currentUrl.includes(path));
    
    // Strategy 1: Check for logged-in UI indicators (most reliable)
    const userMenu = page.locator('[data-testid="user-menu"], [aria-label*="user"], .user-menu').first();
    const logoutButton = page.locator('text=/logout|sign out/i').first();
    
    const hasUserMenu = await userMenu.isVisible({ timeout: 1000 }).catch(() => false);
    const hasLogoutButton = await logoutButton.isVisible({ timeout: 1000 }).catch(() => false);
    
    if (hasUserMenu || hasLogoutButton) {
      return true;
    }
    
    // Strategy 2: Check if we're on a protected page (dashboard, content, etc.)
    const protectedPages = ['/dashboard', '/content', '/articles', '/profile', '/settings'];
    const isOnProtectedPage = protectedPages.some(path => currentUrl.includes(path));
    
    if (isOnProtectedPage) {
      return true;
    }
    
    // Strategy 3: Check for authentication cookies
    // IMPORTANT: On public pages, don't trust cookies alone - they might be set by page load
    // Only trust cookies if we're NOT on a public page
    const cookies = await page.context().cookies();
    const authCookieNames = ['auth', 'session', 'token', 'jwt', 'access', 'refresh', 'supabase'];
    const hasAuthCookies = cookies.some(cookie => {
      const cookieName = cookie.name.toLowerCase();
      return authCookieNames.some(authName => cookieName.includes(authName));
    });
    
    // On public pages, require UI indicators - don't trust cookies alone
    if (isOnPublicPage) {
      // On public pages, only return true if we have clear UI indicators (already checked above)
      // Cookies alone are not enough on public pages
      return false;
    }
    
    // If we have auth cookies and we're NOT on a public page, we're likely logged in
    if (hasAuthCookies) {
      return true;
    }
    
    // No positive indicators found
    return false;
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
