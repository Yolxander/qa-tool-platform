import { test, expect } from '@playwright/test';

/**
 * Smoke Test - Basic Site Accessibility
 * 
 * This is a simple smoke test to verify:
 * 1. The site is accessible
 * 2. Basic page elements load
 * 3. Navigation works
 * 
 * Run this first to ensure the test infrastructure is working.
 */

const BASE_URL = process.env.TEST_BASE_URL || 'https://content.hcbetamerjj.com/';

test.describe('Smoke Tests', () => {
  test('should load the homepage', async ({ page }) => {
    // Use full URL to ensure it works even if baseURL isn't set
    await page.goto(BASE_URL);
    
    // Wait for page to load
    await page.waitForLoadState('domcontentloaded');
    
    // Check that the page loaded
    const body = page.locator('body');
    await expect(body).toBeVisible();
    
    // Check page title
    const title = await page.title();
    expect(title).toBe('MerjjFlow');
    
    // Check main heading is visible
    const mainHeading = page.getByRole('heading', { name: /Create, Manage & Distribute Content/i });
    await expect(mainHeading).toBeVisible();
  });

  test('should have sign in and sign up links', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('domcontentloaded');
    
    // Look for sign in and sign up links (found via MCP server inspection)
    const signInLink = page.getByRole('link', { name: 'Sign in' });
    const signUpLink = page.getByRole('link', { name: 'Sign up' });
    
    // Both should be visible
    await expect(signInLink).toBeVisible();
    await expect(signUpLink).toBeVisible();
    
    // Verify they have correct URLs
    await expect(signInLink).toHaveAttribute('href', '/login');
    await expect(signUpLink).toHaveAttribute('href', '/register');
  });
});
