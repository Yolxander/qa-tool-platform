import { Page, Locator } from '@playwright/test';

/**
 * Selector Helpers
 * 
 * Centralized selectors for form fields based on actual page structure
 */

export const selectors = {
  // Registration form - Step 1
  firstName: (page: Page): Locator => {
    return page.getByRole('textbox', { name: 'John' }).or(
      page.locator('input[placeholder*="John"], input[placeholder*="First" i]').first()
    );
  },
  
  lastName: (page: Page): Locator => {
    return page.getByRole('textbox', { name: 'Smith' }).or(
      page.locator('input[placeholder*="Smith"], input[placeholder*="Last" i]').first()
    );
  },
  
  // Registration form - Step 2
  email: (page: Page, index: number = 0): Locator => {
    if (index === 0) {
      return page.getByRole('textbox', { name: 'you@email.com' }).first().or(
        page.locator('input[type="email"], input[placeholder*="email" i]').first()
      );
    }
    return page.getByRole('textbox', { name: 'you@email.com' }).nth(1).or(
      page.locator('input[type="email"], input[placeholder*="email" i]').nth(1)
    );
  },
  
  // Login form
  loginEmail: (page: Page): Locator => {
    return page.getByRole('textbox', { name: 'johnsmith@example.com' }).or(
      page.locator('input[type="email"], input[placeholder*="email" i]').first()
    );
  },
  
  loginPassword: (page: Page): Locator => {
    return page.getByRole('textbox', { name: 'Enter your password' }).or(
      page.locator('input[type="password"]').first()
    );
  },
  
  // Buttons
  signInButton: (page: Page): Locator => {
    return page.getByRole('button', { name: 'Sign In', exact: true });
  },
  
  nextButton: (page: Page): Locator => {
    return page.getByRole('button', { name: 'Next' });
  },
  
  confirmButton: (page: Page): Locator => {
    return page.getByRole('button', { name: 'Confirm' });
  },
};
