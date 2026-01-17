/**
 * Diff Engine Module
 * 
 * Exports all diff-related utilities for comparing Figma designs with React implementations
 */

// Types
export type {
  DiffClassification,
  DiffSeverity,
  DifferenceType,
  Difference,
  ComponentDiff,
  DiffReport,
  DiffOptions,
  ExplanationContext,
} from './diff-types';

// Main diff engine
export {
  generateDiffReport,
  compareComponents,
} from './diff-engine';

// Classification utilities
export {
  classifyComparison,
  calculateSeverity,
  detectAllDifferences,
  detectColorDifferences,
  detectTypographyDifferences,
  detectDimensionDifferences,
  detectSpacingDifferences,
  detectBorderDifferences,
  detectTextDifferences,
  detectRoleDifferences,
} from './classifier';

// Explanation utilities
export {
  generateSummary,
  generateExplanations,
  generateRecommendations,
  generateOverallSummary,
  formatDifference,
  calculateDiffConfidence,
} from './explanation-generator';

// AI Reasoning utilities
export {
  generateAIReasoning,
  generateUncertaintyWarning,
  isUncertainMatch,
  generateUncertaintyReason,
} from './ai-reasoning-generator';
