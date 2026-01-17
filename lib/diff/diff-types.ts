/**
 * Diff Engine Type Definitions
 * 
 * Defines types for comparing Figma designs with React implementations
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';
import type { MatchResult, SimilarityScores } from '../ai/similarity-types';

/**
 * Classification of component comparison results
 */
export type DiffClassification = 
  | 'match'              // High similarity, implementation matches design
  | 'partial_mismatch'   // Medium similarity, some differences exist
  | 'missing_in_code'    // Figma component has no corresponding React component
  | 'extra_in_code';     // React component has no corresponding Figma component

/**
 * Severity level for differences
 */
export type DiffSeverity = 'none' | 'low' | 'medium' | 'high' | 'critical';

/**
 * Type of difference detected
 */
export type DifferenceType =
  | 'color'
  | 'typography'
  | 'spacing'
  | 'dimensions'
  | 'border'
  | 'text_content'
  | 'role'
  | 'interactivity'
  | 'structure'
  | 'missing'
  | 'extra';

/**
 * Individual difference detail
 */
export interface Difference {
  type: DifferenceType;
  severity: DiffSeverity;
  description: string;           // Human-readable explanation
  expected?: string;              // Expected value from Figma (if applicable)
  actual?: string;                // Actual value from React (if applicable)
  suggestion?: string;            // How to fix it
}

/**
 * Component diff result
 */
export interface ComponentDiff {
  // Classification
  classification: DiffClassification;
  confidence: number;             // 0-1: How confident we are in this classification
  severity: DiffSeverity;         // Overall severity of all differences
  isUncertain: boolean;           // Flag for matches below reliability threshold
  uncertaintyReason?: string;     // Explanation of why this match is uncertain
  
  // Components being compared
  figmaComponent?: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  reactComponent?: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  
  // Similarity scores (if matched)
  scores?: SimilarityScores;
  
  // Differences detected
  differences: Difference[];
  
  // Plain language summary
  summary: string;
  explanation: string[];          // Detailed explanations
  aiReasoning?: string[];         // AI's reasoning for this classification (transparent)
  
  // Recommendations
  recommendations: string[];      // Action items to fix differences
  
  // Metadata
  timestamp: string;
}

/**
 * Complete diff report
 */
export interface DiffReport {
  // Summary statistics
  summary: {
    totalFigmaComponents: number;
    totalReactComponents: number;
    matches: number;
    partialMismatches: number;
    missingInCode: number;
    extraInCode: number;
    overallScore: number;         // 0-100: Overall implementation quality
    avgConfidence: number;         // Average confidence across all diffs
  };
  
  // Categorized results
  results: {
    matches: ComponentDiff[];
    partialMismatches: ComponentDiff[];
    missingInCode: ComponentDiff[];
    extraInCode: ComponentDiff[];
  };
  
  // Overall assessment
  overallSummary: string;
  criticalIssues: ComponentDiff[]; // High severity issues that need immediate attention
  
  // Recommendations by priority
  prioritizedRecommendations: {
    critical: string[];
    high: string[];
    medium: string[];
    low: string[];
  };
  
  // Metadata
  timestamp: string;
  version: string;                // Diff engine version
}

/**
 * Options for diff engine
 */
export interface DiffOptions {
  // Classification thresholds
  matchThreshold?: number;         // Default: 0.8 - scores above = match
  partialThreshold?: number;       // Default: 0.5 - scores above = partial, below = missing
  minConfidence?: number;          // Default: 0.4 - minimum confidence to consider a match
  uncertaintyThreshold?: number;   // Default: 0.6 - confidence below this is marked as uncertain
  
  // Difference detection
  colorTolerance?: number;         // Default: 10 - RGB difference tolerance
  dimensionTolerance?: number;     // Default: 0.1 - percentage difference tolerance (10%)
  spacingTolerance?: number;       // Default: 5 - pixel difference tolerance
  
  // Report options
  includeMinorIssues?: boolean;    // Default: true - include low severity issues
  generateRecommendations?: boolean; // Default: true - generate fix suggestions
  verboseExplanations?: boolean;   // Default: false - include very detailed explanations
}

/**
 * Context for generating explanations
 */
export interface ExplanationContext {
  classification: DiffClassification;
  scores?: SimilarityScores;
  differences: Difference[];
  figmaName?: string;
  reactName?: string;
}

