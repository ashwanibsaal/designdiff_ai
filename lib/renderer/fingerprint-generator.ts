/**
 * Component Fingerprint Generator
 * Orchestrates visual and semantic extraction to generate component fingerprints
 */

import crypto from 'crypto';
import type { ComponentFingerprint, FingerprintOptions, FingerprintComparison } from './fingerprint-types';
import type { RenderResult } from './rendering-types';
import { extractVisualFeatures } from './visual-feature-extractor';
import { extractSemanticFeatures } from './semantic-feature-extractor';

const FINGERPRINT_VERSION = '1.0.0';

/**
 * Generate a hash from fingerprint data
 */
function generateHash(fingerprint: Omit<ComponentFingerprint, 'hash' | 'vectorRepresentation'>): string {
  const data = JSON.stringify({
    visual: fingerprint.visual,
    semantic: fingerprint.semantic,
    componentName: fingerprint.componentName,
  });
  
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Generate vector representation for ML/similarity comparisons
 * Returns a normalized numerical vector
 */
function generateVectorRepresentation(fingerprint: Omit<ComponentFingerprint, 'hash' | 'vectorRepresentation'>): number[] {
  const vector: number[] = [];
  
  const { visual, semantic } = fingerprint;
  
  // Visual features (normalized to 0-1)
  vector.push(
    // Layout (normalized by common screen size)
    visual.layout.width / 1920,
    visual.layout.height / 1080,
    visual.layout.aspectRatio / 10,
    
    // Typography
    visual.typography.averageFontSize / 100,
    visual.typography.fontSizes.length / 10,
    
    // Colors
    visual.colors.all.length / 20,
    visual.complexity.uniqueColors / 20,
    
    // Borders
    visual.borders.averageRadius / 50,
    visual.borders.hasBorders ? 1 : 0,
    
    // Complexity (normalized)
    visual.complexity.complexityScore / 100,
    visual.complexity.elementCount / 100,
    visual.complexity.nestingDepth / 20,
    
    // Spacing
    visual.layout.padding.average / 50,
    visual.layout.margin.average / 50,
  );
  
  // Semantic features (binary and normalized)
  vector.push(
    // Role encoding (one-hot style)
    semantic.role === 'button' ? 1 : 0,
    semantic.role === 'input' ? 1 : 0,
    semantic.role === 'card' ? 1 : 0,
    semantic.role === 'text' ? 1 : 0,
    semantic.roleConfidence,
    
    // Content
    semantic.content.hasText ? 1 : 0,
    semantic.content.hasImages ? 1 : 0,
    semantic.content.hasInputs ? 1 : 0,
    semantic.content.hasButtons ? 1 : 0,
    Math.min(1, semantic.content.totalTextLength / 1000),
    
    // Interactivity
    semantic.interactivity.isClickable ? 1 : 0,
    semantic.interactivity.isFormElement ? 1 : 0,
    semantic.interactivity.interactionLevel === 'high' ? 1 : 0.5,
    
    // Structure
    semantic.structure.hasChildren ? 1 : 0,
    Math.min(1, semantic.structure.childrenCount / 20),
    semantic.structure.isContainer ? 1 : 0,
    
    // Patterns
    semantic.patterns.isCard ? 1 : 0,
    semantic.patterns.isButton ? 1 : 0,
    semantic.patterns.isInput ? 1 : 0,
    semantic.patterns.isList ? 1 : 0,
  );
  
  return vector;
}

/**
 * Generate component fingerprint from render result
 */
export function generateFingerprint(
  renderResult: RenderResult,
  componentName: string,
  options: FingerprintOptions = {}
): ComponentFingerprint {
  console.log(`\n🔍 [Fingerprint Generator] Generating fingerprint for "${componentName}"...`);
  console.log('⏰ Timestamp:', new Date().toISOString());
  
  // Extract features
  const visual = extractVisualFeatures(renderResult.dom, options);
  const semantic = extractSemanticFeatures(renderResult.dom, options);
  
  // Build fingerprint (without hash and vector first)
  const partialFingerprint = {
    componentName,
    timestamp: new Date().toISOString(),
    version: FINGERPRINT_VERSION,
    visual,
    semantic,
  };
  
  // Generate hash
  const hash = generateHash(partialFingerprint);
  console.log(`🔑 Hash: ${hash.substring(0, 16)}...`);
  
  // Generate vector representation
  const vectorRepresentation = generateVectorRepresentation(partialFingerprint);
  console.log(`🔢 Vector: ${vectorRepresentation.length} dimensions`);
  
  const fingerprint: ComponentFingerprint = {
    ...partialFingerprint,
    hash,
    vectorRepresentation,
  };
  
  console.log('✅ Fingerprint generation complete\n');
  
  return fingerprint;
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vec1: number[], vec2: number[]): number {
  if (vec1.length !== vec2.length) {
    throw new Error('Vectors must have the same length');
  }
  
  let dotProduct = 0;
  let mag1 = 0;
  let mag2 = 0;
  
  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    mag1 += vec1[i] * vec1[i];
    mag2 += vec2[i] * vec2[i];
  }
  
  mag1 = Math.sqrt(mag1);
  mag2 = Math.sqrt(mag2);
  
  if (mag1 === 0 || mag2 === 0) return 0;
  
  return dotProduct / (mag1 * mag2);
}

/**
 * Calculate visual similarity between two fingerprints
 */
function calculateVisualSimilarity(fp1: ComponentFingerprint, fp2: ComponentFingerprint): number {
  let score = 0;
  let weights = 0;
  
  // Color similarity (weight: 3)
  const colorOverlap = fp1.visual.colors.all.filter(c1 =>
    fp2.visual.colors.all.some(c2 => c1.normalized === c2.normalized)
  ).length;
  const colorMax = Math.max(fp1.visual.colors.all.length, fp2.visual.colors.all.length);
  if (colorMax > 0) {
    score += (colorOverlap / colorMax) * 3;
    weights += 3;
  }
  
  // Typography similarity (weight: 2)
  const fontSizeDiff = Math.abs(fp1.visual.typography.averageFontSize - fp2.visual.typography.averageFontSize);
  const fontSizeSim = Math.max(0, 1 - (fontSizeDiff / 50));
  score += fontSizeSim * 2;
  weights += 2;
  
  // Border similarity (weight: 1)
  const radiusDiff = Math.abs(fp1.visual.borders.averageRadius - fp2.visual.borders.averageRadius);
  const radiusSim = Math.max(0, 1 - (radiusDiff / 20));
  score += radiusSim * 1;
  weights += 1;
  
  // Layout similarity (weight: 2)
  const aspectDiff = Math.abs(fp1.visual.layout.aspectRatio - fp2.visual.layout.aspectRatio);
  const aspectSim = Math.max(0, 1 - aspectDiff);
  score += aspectSim * 2;
  weights += 2;
  
  // Complexity similarity (weight: 1)
  const complexityDiff = Math.abs(fp1.visual.complexity.complexityScore - fp2.visual.complexity.complexityScore);
  const complexitySim = Math.max(0, 1 - (complexityDiff / 100));
  score += complexitySim * 1;
  weights += 1;
  
  return weights > 0 ? score / weights : 0;
}

/**
 * Calculate semantic similarity between two fingerprints
 */
function calculateSemanticSimilarity(fp1: ComponentFingerprint, fp2: ComponentFingerprint): number {
  let score = 0;
  let weights = 0;
  
  // Role similarity (weight: 4)
  if (fp1.semantic.role === fp2.semantic.role) {
    score += 4;
  }
  weights += 4;
  
  // Content similarity (weight: 2)
  const contentFeatures = ['hasText', 'hasImages', 'hasInputs', 'hasButtons'] as const;
  const contentMatches = contentFeatures.filter(f => 
    fp1.semantic.content[f] === fp2.semantic.content[f]
  ).length;
  score += (contentMatches / contentFeatures.length) * 2;
  weights += 2;
  
  // Interactivity similarity (weight: 2)
  if (fp1.semantic.interactivity.interactionLevel === fp2.semantic.interactivity.interactionLevel) {
    score += 2;
  }
  weights += 2;
  
  // Pattern similarity (weight: 2)
  const patternKeys = Object.keys(fp1.semantic.patterns) as Array<keyof typeof fp1.semantic.patterns>;
  const patternMatches = patternKeys.filter(k =>
    fp1.semantic.patterns[k] === fp2.semantic.patterns[k]
  ).length;
  score += (patternMatches / patternKeys.length) * 2;
  weights += 2;
  
  return weights > 0 ? score / weights : 0;
}

/**
 * Find differences between two fingerprints
 */
function findDifferences(fp1: ComponentFingerprint, fp2: ComponentFingerprint): {
  visual: string[];
  semantic: string[];
} {
  const visual: string[] = [];
  const semantic: string[] = [];
  
  // Visual differences
  if (fp1.visual.colors.all.length !== fp2.visual.colors.all.length) {
    visual.push(`Color count: ${fp1.visual.colors.all.length} vs ${fp2.visual.colors.all.length}`);
  }
  
  const fontSizeDiff = Math.abs(fp1.visual.typography.averageFontSize - fp2.visual.typography.averageFontSize);
  if (fontSizeDiff > 2) {
    visual.push(`Font size: ${fp1.visual.typography.averageFontSize}px vs ${fp2.visual.typography.averageFontSize}px`);
  }
  
  const aspectDiff = Math.abs(fp1.visual.layout.aspectRatio - fp2.visual.layout.aspectRatio);
  if (aspectDiff > 0.5) {
    visual.push(`Aspect ratio: ${fp1.visual.layout.aspectRatio} vs ${fp2.visual.layout.aspectRatio}`);
  }
  
  // Semantic differences
  if (fp1.semantic.role !== fp2.semantic.role) {
    semantic.push(`Role: ${fp1.semantic.role} vs ${fp2.semantic.role}`);
  }
  
  if (fp1.semantic.interactivity.interactionLevel !== fp2.semantic.interactivity.interactionLevel) {
    semantic.push(`Interactivity: ${fp1.semantic.interactivity.interactionLevel} vs ${fp2.semantic.interactivity.interactionLevel}`);
  }
  
  if (fp1.semantic.structure.childrenCount !== fp2.semantic.structure.childrenCount) {
    semantic.push(`Children: ${fp1.semantic.structure.childrenCount} vs ${fp2.semantic.structure.childrenCount}`);
  }
  
  return { visual, semantic };
}

/**
 * Compare two component fingerprints
 */
export function compareFingerprints(
  fp1: ComponentFingerprint,
  fp2: ComponentFingerprint
): FingerprintComparison {
  console.log(`\n🔬 [Fingerprint Comparison] Comparing "${fp1.componentName}" vs "${fp2.componentName}"...`);
  
  // Calculate similarities
  const visualSimilarity = calculateVisualSimilarity(fp1, fp2);
  const semanticSimilarity = calculateSemanticSimilarity(fp1, fp2);
  
  // Vector-based similarity (overall)
  const vectorSimilarity = cosineSimilarity(fp1.vectorRepresentation, fp2.vectorRepresentation);
  
  // Weighted average (visual: 40%, semantic: 40%, vector: 20%)
  const overallSimilarity = (
    visualSimilarity * 0.4 +
    semanticSimilarity * 0.4 +
    vectorSimilarity * 0.2
  );
  
  // Find differences
  const differences = findDifferences(fp1, fp2);
  
  // Calculate final score (0-100)
  const score = Math.round(overallSimilarity * 100);
  
  console.log(`  📊 Visual similarity: ${Math.round(visualSimilarity * 100)}%`);
  console.log(`  📊 Semantic similarity: ${Math.round(semanticSimilarity * 100)}%`);
  console.log(`  📊 Vector similarity: ${Math.round(vectorSimilarity * 100)}%`);
  console.log(`  🎯 Overall score: ${score}/100`);
  console.log(`  ⚠️  Differences: ${differences.visual.length + differences.semantic.length}`);
  console.log('✅ Comparison complete\n');
  
  return {
    fingerprint1: fp1.componentName,
    fingerprint2: fp2.componentName,
    similarity: overallSimilarity,
    visualSimilarity,
    semanticSimilarity,
    differences,
    score,
  };
}

/**
 * Batch generate fingerprints for multiple components
 */
export function generateFingerprints(
  renderResults: RenderResult[],
  options: FingerprintOptions = {}
): ComponentFingerprint[] {
  console.log(`\n🔍 [Batch Fingerprint Generator] Generating ${renderResults.length} fingerprints...`);
  
  const fingerprints = renderResults.map(result => 
    generateFingerprint(result, result.componentName, options)
  );
  
  console.log(`✅ Generated ${fingerprints.length} fingerprints`);
  
  return fingerprints;
}

