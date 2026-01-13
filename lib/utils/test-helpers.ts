/**
 * Test Utility Functions
 * 
 * General utility functions for test management and execution
 */

import { format, parseISO } from 'date-fns';

/**
 * Format duration in milliseconds to human-readable string
 */
export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  if (ms < 60000) {
    return `${(ms / 1000).toFixed(2)}s`;
  }
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(2);
  return `${minutes}m ${seconds}s`;
}

/**
 * Format date to readable string
 */
export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'PPp');
}

/**
 * Get status color for UI display
 */
export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'passed':
    case 'success':
      return 'text-green-600 dark:text-green-400';
    case 'failed':
    case 'failure':
      return 'text-red-600 dark:text-red-400';
    case 'running':
    case 'queued':
      return 'text-yellow-600 dark:text-yellow-400';
    case 'skipped':
      return 'text-gray-600 dark:text-gray-400';
    case 'cancelled':
      return 'text-gray-500 dark:text-gray-500';
    default:
      return 'text-gray-600 dark:text-gray-400';
  }
}

/**
 * Get status badge variant for UI components
 */
export function getStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status.toLowerCase()) {
    case 'passed':
    case 'success':
      return 'default';
    case 'failed':
    case 'failure':
      return 'destructive';
    case 'running':
    case 'queued':
      return 'secondary';
    default:
      return 'outline';
  }
}

/**
 * Calculate pass rate percentage
 */
export function calculatePassRate(passed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((passed / total) * 100);
}

/**
 * Truncate error message for display
 */
export function truncateError(error: string | null, maxLength: number = 200): string {
  if (!error) return '';
  if (error.length <= maxLength) return error;
  return error.substring(0, maxLength) + '...';
}
