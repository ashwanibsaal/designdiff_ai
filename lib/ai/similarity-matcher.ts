/**
 * AI-based Similarity Matcher
 * 
 * Compares Figma and React components using embeddings and multi-dimensional scoring.
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';
import type {
  SimilarityScores,
  MatchResult,
  ComponentEmbedding,
} from './similarity-types';
import type { MatchingOptions, MatchingResult } from './similarity-types';
import {
  generateEmbedding,
  generateEmbeddings,
  cosineSimilarity,
  euclideanSimilarity,
} from './embedding-generator';

/**
 * Default matching options
 */
const DEFAULT_OPTIONS: Required<MatchingOptions> = {
  minConfidence: 0.5,
  topN: 10,
  weights: {
    semantic: 0.3,
    visual: 0.3,
    layout: 0.2,
    text: 0.2,
  },
  useAIEmbeddings: true,
};

/**
 * Calculate similarity scores between two embeddings
 */
function calculateSimilarityScores(
  figmaEmbedding: ComponentEmbedding,
  reactEmbedding: ComponentEmbedding,
  weights: Required<MatchingOptions>['weights']
): SimilarityScores {
  const { embeddings: figmaEmb } = figmaEmbedding;
  const { embeddings: reactEmb } = reactEmbedding;
  
  // Calculate similarity for each dimension using cosine similarity
  const semantic = cosineSimilarity(figmaEmb.semantic, reactEmb.semantic);
  const visual = cosineSimilarity(figmaEmb.visual, reactEmb.visual);
  const layout = cosineSimilarity(figmaEmb.layout, reactEmb.layout);
  const text = cosineSimilarity(figmaEmb.text, reactEmb.text);
  
  // Calculate weighted overall score (ensure weights are not undefined)
  const overall =
    semantic * (weights.semantic ?? 0.3) +
    visual * (weights.visual ?? 0.3) +
    layout * (weights.layout ?? 0.2) +
    text * (weights.text ?? 0.2);
  
  return {
    semantic: Math.max(0, Math.min(1, semantic)),
    visual: Math.max(0, Math.min(1, visual)),
    layout: Math.max(0, Math.min(1, layout)),
    text: Math.max(0, Math.min(1, text)),
    overall: Math.max(0, Math.min(1, overall)),
  };
}

/**
 * Calculate confidence score based on multiple factors
 */
function calculateConfidence(
  scores: SimilarityScores,
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint
): number {
  // Base confidence from overall score
  let confidence = scores.overall;
  
  // Boost confidence if role matches exactly
  if (figmaFingerprint.semantic.role === reactFingerprint.semantic.role) {
    confidence += 0.1;
  }
  
  // Boost confidence if dimensions are similar
  const figmaAspectRatio = figmaFingerprint.visual.layout.aspectRatio;
  const reactAspectRatio = reactFingerprint.visual.layout.aspectRatio;
  const dimSimilarity =
    1 - Math.abs(figmaAspectRatio - reactAspectRatio);
  if (dimSimilarity > 0.8) {
    confidence += 0.05;
  }
  
  // Boost confidence if text content is similar
  const figmaText = figmaFingerprint.semantic.content.text.join(' ').toLowerCase().trim();
  const reactText = reactFingerprint.semantic.content.text.join(' ').toLowerCase().trim();
  if (figmaText && reactText && figmaText === reactText) {
    confidence += 0.15;
  } else if (figmaText && reactText && figmaText.includes(reactText)) {
    confidence += 0.1;
  }
  
  // Reduce confidence if scores are very inconsistent
  const scoreVariance = Math.sqrt(
    Math.pow(scores.semantic - scores.overall, 2) +
    Math.pow(scores.visual - scores.overall, 2) +
    Math.pow(scores.layout - scores.overall, 2) +
    Math.pow(scores.text - scores.overall, 2)
  ) / 4;
  
  if (scoreVariance > 0.3) {
    confidence -= 0.1;
  }
  
  return Math.max(0, Math.min(1, confidence));
}

/**
 * Generate explanation for a match
 */
function generateExplanation(
  scores: SimilarityScores,
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  confidence: number
): string[] {
  const explanations: string[] = [];
  
  // Overall confidence
  if (confidence > 0.8) {
    explanations.push('High confidence match - strong similarity across all dimensions');
  } else if (confidence > 0.6) {
    explanations.push('Medium confidence match - good similarity in key areas');
  } else {
    explanations.push('Low confidence match - some similarities but notable differences');
  }
  
  // Role matching
  if (figmaFingerprint.semantic.role === reactFingerprint.semantic.role) {
    explanations.push(`Both are ${figmaFingerprint.semantic.role} components`);
  } else {
    explanations.push(
      `Different roles: Figma is ${figmaFingerprint.semantic.role}, React is ${reactFingerprint.semantic.role}`
    );
  }
  
  // Semantic similarity
  if (scores.semantic > 0.7) {
    explanations.push('Strong semantic match - similar behavior and structure');
  } else if (scores.semantic < 0.4) {
    explanations.push('Weak semantic match - different behavior patterns');
  }
  
  // Visual similarity
  if (scores.visual > 0.7) {
    explanations.push('Strong visual match - similar colors and styling');
  } else if (scores.visual < 0.4) {
    explanations.push('Weak visual match - different visual appearance');
  }
  
  // Layout similarity
  if (scores.layout > 0.7) {
    explanations.push('Strong layout match - similar dimensions and spacing');
  } else if (scores.layout < 0.4) {
    explanations.push('Weak layout match - different sizing or spacing');
  }
  
  // Text similarity
  const figmaText = figmaFingerprint.semantic.content.text.join(' ').trim();
  const reactText = reactFingerprint.semantic.content.text.join(' ').trim();
  if (figmaText && reactText) {
    if (scores.text > 0.7) {
      explanations.push(`Text content is similar: "${figmaText}" ≈ "${reactText}"`);
    } else {
      explanations.push(`Text content differs: "${figmaText}" vs "${reactText}"`);
    }
  } else if (!figmaText && !reactText) {
    explanations.push('Both components have no text content');
  }
  
  return explanations;
}

/**
 * Find best matches between Figma and React components
 */
export function findMatches(
  figmaComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  reactComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  options: MatchingOptions = {}
): MatchingResult {
  console.log('[Similarity Matcher] Starting match process...');
  console.log(`[Similarity Matcher] Figma components: ${figmaComponents.length}`);
  console.log(`[Similarity Matcher] React components: ${reactComponents.length}`);
  
  // Merge options with defaults
  const opts: Required<MatchingOptions> = {
    ...DEFAULT_OPTIONS,
    ...options,
    weights: {
      ...DEFAULT_OPTIONS.weights,
      ...options.weights,
    },
  };
  
  console.log('[Similarity Matcher] Options:', opts);
  
  // Generate embeddings
  console.log('[Similarity Matcher] Generating embeddings...');
  const figmaEmbeddings = generateEmbeddings(figmaComponents);
  const reactEmbeddings = generateEmbeddings(reactComponents);
  
  // Calculate all pairwise similarities
  console.log('[Similarity Matcher] Calculating pairwise similarities...');
  const allMatches: MatchResult[] = [];
  
  for (const figmaEmb of figmaEmbeddings) {
    for (const reactEmb of reactEmbeddings) {
      const scores = calculateSimilarityScores(figmaEmb, reactEmb, opts.weights);
      const confidence = calculateConfidence(
        scores,
        figmaEmb.fingerprint,
        reactEmb.fingerprint
      );
      
      // Only include matches above minimum confidence
      if (confidence >= opts.minConfidence) {
        allMatches.push({
          figmaComponent: {
            name: figmaEmb.componentName,
            fingerprint: figmaEmb.fingerprint,
          },
          reactComponent: {
            name: reactEmb.componentName,
            fingerprint: reactEmb.fingerprint,
          },
          scores,
          confidence,
          rank: 0, // Will be set after sorting
          explanation: generateExplanation(
            scores,
            figmaEmb.fingerprint,
            reactEmb.fingerprint,
            confidence
          ),
        });
      }
    }
  }
  
  console.log(`[Similarity Matcher] Found ${allMatches.length} potential matches`);
  
  // Sort by confidence (descending)
  allMatches.sort((a, b) => b.confidence - a.confidence);
  
  // Assign ranks
  allMatches.forEach((match, index) => {
    match.rank = index + 1;
  });
  
  // Take top N matches
  const topMatches = allMatches.slice(0, opts.topN);
  
  // Calculate summary statistics
  const highConfidenceMatches = allMatches.filter(m => m.confidence > 0.8).length;
  const mediumConfidenceMatches = allMatches.filter(
    m => m.confidence >= 0.6 && m.confidence <= 0.8
  ).length;
  const lowConfidenceMatches = allMatches.filter(m => m.confidence < 0.6).length;
  
  const avgConfidence =
    allMatches.length > 0
      ? allMatches.reduce((sum, m) => sum + m.confidence, 0) / allMatches.length
      : 0;
  
  // Find unmatched components
  const matchedFigmaNames = new Set(topMatches.map(m => m.figmaComponent.name));
  const matchedReactNames = new Set(topMatches.map(m => m.reactComponent.name));
  
  const unmatchedFigma = figmaComponents
    .filter(c => !matchedFigmaNames.has(c.name))
    .map(c => c.name);
  
  const unmatchedReact = reactComponents
    .filter(c => !matchedReactNames.has(c.name))
    .map(c => c.name);
  
  const result: MatchingResult = {
    matches: topMatches,
    summary: {
      totalComparisons: figmaComponents.length * reactComponents.length,
      matchesFound: allMatches.length,
      avgConfidence,
      highConfidenceMatches,
      mediumConfidenceMatches,
      lowConfidenceMatches,
    },
    unmatched: {
      figma: unmatchedFigma,
      react: unmatchedReact,
    },
  };
  
  console.log('[Similarity Matcher] Match summary:', result.summary);
  console.log(`[Similarity Matcher] Returning top ${topMatches.length} matches`);
  
  return result;
}

/**
 * Find best match for a single component
 */
export function findBestMatch(
  component: { name: string; fingerprint: ComponentFingerprint },
  candidates: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  options: MatchingOptions = {}
): MatchResult | null {
  console.log(`[Similarity Matcher] Finding best match for: ${component.name}`);
  
  const result = findMatches([component], candidates, {
    ...options,
    topN: 1,
  });
  
  return result.matches[0] || null;
}

/**
 * Compare two specific components
 */
export function compareComponents(
  figmaComponent: { name: string; fingerprint: ComponentFingerprint },
  reactComponent: { name: string; fingerprint: ComponentFingerprint },
  options: MatchingOptions = {}
): MatchResult {
  console.log(
    `[Similarity Matcher] Comparing: ${figmaComponent.name} vs ${reactComponent.name}`
  );
  
  const opts: Required<MatchingOptions> = {
    ...DEFAULT_OPTIONS,
    ...options,
    weights: {
      ...DEFAULT_OPTIONS.weights,
      ...options.weights,
    },
  };
  
  const figmaEmb = generateEmbedding(figmaComponent.name, figmaComponent.fingerprint);
  const reactEmb = generateEmbedding(reactComponent.name, reactComponent.fingerprint);
  
  const scores = calculateSimilarityScores(figmaEmb, reactEmb, opts.weights);
  const confidence = calculateConfidence(
    scores,
    figmaComponent.fingerprint,
    reactComponent.fingerprint
  );
  
  return {
    figmaComponent,
    reactComponent,
    scores,
    confidence,
    rank: 1,
    explanation: generateExplanation(
      scores,
      figmaComponent.fingerprint,
      reactComponent.fingerprint,
      confidence
    ),
  };
}

