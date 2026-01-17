/**
 * Cleanup Manager
 * Manages automatic cleanup of temporary directories
 */

import { cleanupTempDirectory } from './file-extractor';

interface CleanupTask {
  path: string;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

class CleanupManager {
  private tasks: Map<string, CleanupTask> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly defaultTTL = 60 * 60 * 1000; // 1 hour default

  /**
   * Schedules a directory for cleanup
   */
  scheduleCleanup(path: string, ttlMs?: number): void {
    const task: CleanupTask = {
      path,
      timestamp: Date.now(),
      ttl: ttlMs || this.defaultTTL,
    };

    this.tasks.set(path, task);

    // Start cleanup interval if not already running
    if (!this.cleanupInterval) {
      this.startCleanupInterval();
    }
  }

  /**
   * Immediately cleans up a specific path
   */
  cleanupNow(path: string): void {
    cleanupTempDirectory(path);
    this.tasks.delete(path);
  }

  /**
   * Cleans up all expired tasks
   */
  cleanupExpired(): void {
    const now = Date.now();
    const expiredPaths: string[] = [];

    this.tasks.forEach((task, path) => {
      if (now - task.timestamp > task.ttl) {
        expiredPaths.push(path);
      }
    });

    expiredPaths.forEach((path) => {
      this.cleanupNow(path);
    });

    // Stop interval if no more tasks
    if (this.tasks.size === 0 && this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Starts the cleanup interval
   */
  private startCleanupInterval(): void {
    // Check every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpired();
    }, 5 * 60 * 1000);
  }

  /**
   * Cleans up all scheduled tasks
   */
  cleanupAll(): void {
    this.tasks.forEach((_, path) => {
      cleanupTempDirectory(path);
    });
    this.tasks.clear();

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Gets the number of scheduled cleanup tasks
   */
  getTaskCount(): number {
    return this.tasks.size;
  }
}

// Singleton instance
export const cleanupManager = new CleanupManager();

// Cleanup on process exit
if (typeof process !== 'undefined') {
  process.on('exit', () => {
    cleanupManager.cleanupAll();
  });

  process.on('SIGINT', () => {
    cleanupManager.cleanupAll();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    cleanupManager.cleanupAll();
    process.exit(0);
  });
}

