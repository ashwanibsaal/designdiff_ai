/**
 * AI Module - Similarity Matching and Embeddings
 * 
 * Exports all AI-related utilities for component comparison.
 */

// Types
export type {
  SimilarityScores,
  MatchResult,
  MatchingOptions,
  MatchingResult,
  EmbeddingVector,
  ComponentEmbedding,
} from './similarity-types';

// Embedding generation
export {
  generateEmbedding,
  generateEmbeddings,
  cosineSimilarity,
  euclideanSimilarity,
} from './embedding-generator';

// Similarity matching
export {
  findMatches,
  findBestMatch,
  compareComponents as compareComponentsAI,
} from './similarity-matcher';
