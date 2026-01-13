import { FullConfig } from '@playwright/test';

/**
 * Global Teardown
 * 
 * Runs once after all tests.
 * Use this to:
 * - Clean up test data
 * - Close connections
 * - Generate reports
 */
async function globalTeardown(config: FullConfig) {
  console.log('Running global teardown...');
  
  // Clean up test data if needed
  // For example, delete test users created during tests
  
  console.log('Global teardown completed');
}

export default globalTeardown;
