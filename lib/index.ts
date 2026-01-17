/**
 * Main Library Export
 * 
 * Central export point for all library modules
 */

// Export AI module (with renamed compareComponents to avoid conflict)
export * from './ai';

// Export other modules
export * from './ast';
export * from './diff';
export * from './figma';
export * from './renderer';

// Re-export with clear naming to avoid conflicts
export { compareComponentsAI } from './ai';
export { compareComponents as compareComponentsDiff } from './diff';

