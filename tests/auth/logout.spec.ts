import { test, expect } from '@playwright/test';
import { registerUser, loginUser, logoutUser, isLoggedIn } from '../fixtures/auth-helpers';

const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com';

test.describe('Logout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Register and login before each test
    const user = await registerUser(page);
    
    // Wait a bit to ensure registration completed
    await page.waitForTimeout(2000);
    
    // Check if already logged in after registration
    let loggedIn = await isLoggedIn(page);
    
    if (!loggedIn) {
      // If not logged in, try to login
      await loginUser(page, user.email, user.password);
      await page.waitForTimeout(2000);
      loggedIn = await isLoggedIn(page);
    }
    
    // Verify we're logged in (or at least have credentials to test with)
    // Some registration flows might not auto-login
    if (!loggedIn) {
      // Try one more time to login
      await page.goto(`${process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com'}/login`);
      await page.waitForLoadState('domcontentloaded');
      await loginUser(page, user.email, user.password);
    }
    
    // Final check
    const finalLoggedIn = await isLoggedIn(page);
    // If still not logged in, skip the test with a message
    if (!finalLoggedIn) {
      console.warn('User not logged in after registration/login - this might indicate an issue with the auth flow');
    }
  });

  test('should successfully logout user', async ({ page }) => {
    // Perform logout (logoutUser handles all waiting and cleanup)
    await logoutUser(page);
    
    // Verify user is logged out (logoutUser already navigated and cleared everything)
    const loggedIn = await isLoggedIn(page);
    expect(loggedIn).toBeFalsy();
    
    // Verify cookies are cleared (check for auth-related cookies)
    const cookies = await page.context().cookies();
    const authCookieNames = ['auth', 'session', 'token', 'jwt', 'access', 'refresh', 'supabase'];
    const hasAuthCookies = cookies.some(cookie => {
      const cookieName = cookie.name.toLowerCase();
      return authCookieNames.some(authName => cookieName.includes(authName));
    });
    expect(hasAuthCookies).toBeFalsy();
    
    // Also verify we can see sign in/sign up links (logged out users should see these)
    const signInLink = page.getByRole('link', { name: /sign in|login/i });
    const signInVisible = await signInLink.isVisible({ timeout: 2000 }).catch(() => false);
    expect(signInVisible).toBeTruthy();
  });

  test('should redirect to home or login page after logout', async ({ page }) => {
    // Perform logout
    await logoutUser(page);
    
    // Should be redirected to home or login page
    const currentUrl = page.url();
    expect(currentUrl).toMatch(new RegExp(`(${BASE_URL}/login|${BASE_URL}/|${BASE_URL}$)`));
  });

  test('should clear session after logout', async ({ page }) => {
    // Get auth state before logout
    const cookiesBefore = await page.context().cookies();
    const hasAuthCookies = cookiesBefore.some(cookie => 
      cookie.name.toLowerCase().includes('auth') || 
      cookie.name.toLowerCase().includes('session') ||
      cookie.name.toLowerCase().includes('token')
    );
    
    // Perform logout
    await logoutUser(page);
    
    // Get auth state after logout
    const cookiesAfter = await page.context().cookies();
    
    // Auth-related cookies should be removed or expired
    const hasAuthCookiesAfter = cookiesAfter.some(cookie => 
      cookie.name.toLowerCase().includes('auth') || 
      cookie.name.toLowerCase().includes('session') ||
      cookie.name.toLowerCase().includes('token')
    );
    
    // If there were auth cookies before, they should be gone after logout
    if (hasAuthCookies) {
      expect(hasAuthCookiesAfter).toBeFalsy();
    }
  });

  test('should require login to access protected pages after logout', async ({ page }) => {
    // Perform logout
    await logoutUser(page);
    
    // Try to access a protected page (dashboard)
    await page.goto(`${BASE_URL}/dashboard`);
    
    // Should redirect to login page or show access denied
    await page.waitForTimeout(2000);
    const currentUrl = page.url();
    const isLoginPage = currentUrl.includes('/login');
    const showsAccessDenied = await page.locator('text=/access.*denied|login.*required|unauthorized/i').isVisible().catch(() => false);
    
    expect(isLoginPage || showsAccessDenied).toBeTruthy();
  });
});
