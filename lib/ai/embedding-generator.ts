/**
 * Embedding Generator for Component Fingerprints
 * 
 * Converts component fingerprints into dense embedding vectors
 * for AI-based similarity matching.
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';
import type { EmbeddingVector, ComponentEmbedding } from './similarity-types';

/**
 * Normalize a value to 0-1 range
 */
function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Extract semantic features as embedding vector
 */
function extractSemanticEmbedding(fingerprint: ComponentFingerprint): number[] {
  const { semantic } = fingerprint;
  
  // Role encoding (one-hot style with continuous values)
  const roleMap: Record<string, number> = {
    button: 0.9,
    input: 0.8,
    card: 0.7,
    text: 0.6,
    container: 0.5,
    image: 0.4,
    icon: 0.3,
    unknown: 0.1,
  };
  
  const roleScore = roleMap[semantic.role] || 0.1;
  
  // Interactivity features
  const isClickable = semantic.interactivity.isClickable ? 1 : 0;
  const isFormElement = semantic.interactivity.isFormElement ? 1 : 0;
  const hasHoverState = semantic.interactivity.hasHoverState ? 1 : 0;
  const interactionLevelMap: Record<string, number> = {
    none: 0,
    low: 0.33,
    medium: 0.66,
    high: 1,
  };
  const interactionLevel = interactionLevelMap[semantic.interactivity.interactionLevel] || 0;
  const interactivityScore = (isClickable + interactionLevel) / 2;
  
  // Structure features
  const hasChildren = semantic.structure.hasChildren ? 1 : 0;
  const childCount = normalize(semantic.structure.childrenCount || 0, 0, 10);
  const isContainer = semantic.structure.isContainer ? 1 : 0;
  
  // Pattern features (using available pattern booleans)
  const isCard = semantic.patterns.isCard ? 1 : 0;
  const isButton = semantic.patterns.isButton ? 1 : 0;
  const isInput = semantic.patterns.isInput ? 1 : 0;
  
  return [
    roleScore,
    isClickable,
    isFormElement,
    hasHoverState,
    interactionLevel,
    interactivityScore,
    hasChildren,
    childCount,
    isContainer,
    isCard,
    isButton,
    isInput,
  ];
}

/**
 * Extract visual features as embedding vector
 */
function extractVisualEmbedding(fingerprint: ComponentFingerprint): number[] {
  const { visual } = fingerprint;
  
  // Color features (from color arrays - use primary colors)
  // Extract RGB from hex color strings
  const parseColor = (hex: string): { r: number; g: number; b: number; a: number } => {
    const normalized = hex.replace(/^#/, '');
    const r = parseInt(normalized.substring(0, 2), 16);
    const g = parseInt(normalized.substring(2, 4), 16);
    const b = parseInt(normalized.substring(4, 6), 16);
    return { r, g, b, a: 1 };
  };
  
  const bgColor = visual.colors.background[0]
    ? parseColor(visual.colors.background[0].normalized)
    : { r: 255, g: 255, b: 255, a: 1 };
  const bgR = normalize(bgColor.r, 0, 255);
  const bgG = normalize(bgColor.g, 0, 255);
  const bgB = normalize(bgColor.b, 0, 255);
  const bgA = bgColor.a;
  
  const textColor = visual.colors.text[0]
    ? parseColor(visual.colors.text[0].normalized)
    : { r: 0, g: 0, b: 0, a: 1 };
  const textR = normalize(textColor.r, 0, 255);
  const textG = normalize(textColor.g, 0, 255);
  const textB = normalize(textColor.b, 0, 255);
  const textA = textColor.a;
  
  // Typography features
  const fontSize = normalize(visual.typography.averageFontSize, 8, 72);
  const fontWeight = visual.typography.fontWeights[0]
    ? normalize(visual.typography.fontWeights[0], 100, 900)
    : 0.4;
  const lineHeight = visual.typography.lineHeights[0]
    ? normalize(visual.typography.lineHeights[0], 1, 3)
    : 0.5;
  
  // Border features
  const borderRadius = normalize(visual.borders.averageRadius, 0, 50);
  const borderWidth = visual.borders.widths[0]
    ? normalize(visual.borders.widths[0], 0, 10)
    : 0;
  const hasBorder = visual.borders.hasBorders ? 1 : 0;
  
  // Complexity
  const complexity = normalize(visual.complexity.complexityScore, 0, 100);
  
  return [
    bgR, bgG, bgB, bgA,
    textR, textG, textB, textA,
    fontSize,
    fontWeight,
    lineHeight,
    borderRadius,
    borderWidth,
    hasBorder,
    complexity,
  ];
}

/**
 * Extract layout features as embedding vector
 */
function extractLayoutEmbedding(fingerprint: ComponentFingerprint): number[] {
  const { visual } = fingerprint;
  
  // Dimensions from layout
  const width = normalize(visual.layout.width, 0, 2000);
  const height = normalize(visual.layout.height, 0, 2000);
  const aspectRatio = visual.layout.aspectRatio;
  
  // Spacing from layout
  const padding = visual.layout.padding;
  const avgPadding = normalize(padding.average, 0, 50);
  
  const margin = visual.layout.margin;
  const avgMargin = normalize(margin.average, 0, 50);
  
  // Area
  const area = normalize(visual.layout.area, 0, 1000000);
  
  return [
    width,
    height,
    aspectRatio,
    avgPadding,
    avgMargin,
    area,
  ];
}

/**
 * Extract text features as embedding vector
 */
function extractTextEmbedding(fingerprint: ComponentFingerprint): number[] {
  const { semantic } = fingerprint;
  const text = semantic.content.text.join(' ').trim().toLowerCase();
  
  // Text length (normalized)
  const textLength = normalize(text.length, 0, 200);
  
  // Has text
  const hasText = text.length > 0 ? 1 : 0;
  
  // Text patterns (simple heuristics)
  const hasNumbers = /\d/.test(text) ? 1 : 0;
  const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(text) ? 1 : 0;
  const hasUpperCase = /[A-Z]/.test(text) ? 1 : 0;
  
  // Common UI text patterns
  const isButton = /(click|submit|send|save|cancel|ok|yes|no|confirm)/i.test(text) ? 1 : 0;
  const isLabel = /(name|email|password|phone|address|search)/i.test(text) ? 1 : 0;
  const isHeading = text.length > 0 && text.length < 50 && hasUpperCase ? 1 : 0;
  
  // Character n-gram encoding (simplified)
  // Count common character patterns
  const vowelRatio = (text.match(/[aeiou]/g) || []).length / (text.length || 1);
  const spaceRatio = (text.match(/\s/g) || []).length / (text.length || 1);
  
  return [
    textLength,
    hasText,
    hasNumbers,
    hasSpecialChars,
    hasUpperCase,
    isButton,
    isLabel,
    isHeading,
    vowelRatio,
    spaceRatio,
  ];
}

/**
 * Combine all embeddings into a unified vector
 */
function combineEmbeddings(
  semantic: number[],
  visual: number[],
  layout: number[],
  text: number[]
): number[] {
  // Weighted combination
  const weights = {
    semantic: 0.3,
    visual: 0.3,
    layout: 0.2,
    text: 0.2,
  };
  
  // Normalize each embedding to same length (pad or truncate to 16 dimensions each)
  const targetDim = 16;
  
  const normalizeLength = (vec: number[]): number[] => {
    if (vec.length >= targetDim) {
      return vec.slice(0, targetDim);
    }
    return [...vec, ...Array(targetDim - vec.length).fill(0)];
  };
  
  const semNorm = normalizeLength(semantic);
  const visNorm = normalizeLength(visual);
  const layNorm = normalizeLength(layout);
  const txtNorm = normalizeLength(text);
  
  // Weighted concatenation
  return [
    ...semNorm.map(v => v * weights.semantic),
    ...visNorm.map(v => v * weights.visual),
    ...layNorm.map(v => v * weights.layout),
    ...txtNorm.map(v => v * weights.text),
  ];
}

/**
 * Generate embeddings for a component fingerprint
 */
export function generateEmbedding(
  componentName: string,
  fingerprint: ComponentFingerprint
): ComponentEmbedding {
  console.log(`[Embedding] Generating embeddings for: ${componentName}`);
  
  const semantic = extractSemanticEmbedding(fingerprint);
  const visual = extractVisualEmbedding(fingerprint);
  const layout = extractLayoutEmbedding(fingerprint);
  const text = extractTextEmbedding(fingerprint);
  const combined = combineEmbeddings(semantic, visual, layout, text);
  
  console.log(`[Embedding] Generated embeddings with dimensions: semantic=${semantic.length}, visual=${visual.length}, layout=${layout.length}, text=${text.length}, combined=${combined.length}`);
  
  return {
    componentName,
    fingerprint,
    embeddings: {
      semantic,
      visual,
      layout,
      text,
      combined,
    },
  };
}

/**
 * Generate embeddings for multiple components
 */
export function generateEmbeddings(
  components: Array<{ name: string; fingerprint: ComponentFingerprint }>
): ComponentEmbedding[] {
  console.log(`[Embedding] Generating embeddings for ${components.length} components...`);
  
  const embeddings = components.map(({ name, fingerprint }) =>
    generateEmbedding(name, fingerprint)
  );
  
  console.log(`[Embedding] Successfully generated ${embeddings.length} embeddings`);
  
  return embeddings;
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector dimensions must match: ${a.length} vs ${b.length}`);
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  
  return dotProduct / denominator;
}

/**
 * Calculate Euclidean distance between two vectors (normalized to 0-1)
 */
export function euclideanSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector dimensions must match: ${a.length} vs ${b.length}`);
  }
  
  let sumSquares = 0;
  for (let i = 0; i < a.length; i++) {
    sumSquares += Math.pow(a[i] - b[i], 2);
  }
  
  const distance = Math.sqrt(sumSquares);
  // Normalize to 0-1 range (inverse, so higher = more similar)
  // Assuming max distance is sqrt(dim) for normalized vectors
  const maxDistance = Math.sqrt(a.length);
  return 1 - Math.min(distance / maxDistance, 1);
}

