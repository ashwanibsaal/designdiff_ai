/**
 * AI-based Similarity Matching Types
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';

export interface SimilarityScores {
  semantic: number;      // 0-1: Component role and behavior similarity
  visual: number;        // 0-1: Colors, typography, borders similarity
  layout: number;        // 0-1: Dimensions, spacing, positioning similarity
  text: number;          // 0-1: Text content similarity
  overall: number;       // 0-1: Weighted average of all scores
}

export interface MatchResult {
  figmaComponent: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  reactComponent: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  scores: SimilarityScores;
  confidence: number;    // 0-1: How confident we are in this match
  rank: number;          // Position in sorted results
  explanation: string[];  // Human-readable reasons for the match
}

export interface MatchingOptions {
  minConfidence?: number;      // Minimum confidence to include (default: 0.5)
  topN?: number;               // Return top N matches (default: 10)
  weights?: {
    semantic?: number;         // Weight for semantic similarity (default: 0.3)
    visual?: number;           // Weight for visual similarity (default: 0.3)
    layout?: number;           // Weight for layout similarity (default: 0.2)
    text?: number;             // Weight for text similarity (default: 0.2)
  };
  useAIEmbeddings?: boolean;   // Use AI embeddings for enhanced matching (default: true)
}

export interface MatchingResult {
  matches: MatchResult[];
  summary: {
    totalComparisons: number;
    matchesFound: number;
    avgConfidence: number;
    highConfidenceMatches: number;  // confidence > 0.8
    mediumConfidenceMatches: number; // confidence 0.6-0.8
    lowConfidenceMatches: number;    // confidence < 0.6
  };
  unmatched: {
    figma: string[];  // Figma components with no good match
    react: string[];  // React components with no good match
  };
}

export interface EmbeddingVector {
  semantic: number[];    // Embedding for semantic features
  visual: number[];      // Embedding for visual features
  layout: number[];      // Embedding for layout features
  text: number[];        // Embedding for text features
  combined: number[];    // Combined embedding
}

export interface ComponentEmbedding {
  componentName: string;
  fingerprint: ComponentFingerprint;
  embeddings: EmbeddingVector;
}

