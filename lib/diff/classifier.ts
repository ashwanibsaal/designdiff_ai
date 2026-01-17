/**
 * Diff Classification Logic
 * 
 * Classifies component comparisons into match, partial mismatch, missing, or extra
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';
import type { SimilarityScores } from '../ai/similarity-types';
import type { 
  DiffClassification, 
  DiffSeverity, 
  Difference,
  DifferenceType,
  DiffOptions 
} from './diff-types';

/**
 * Default classification thresholds
 */
const DEFAULT_OPTIONS: Required<DiffOptions> = {
  matchThreshold: 0.8,
  partialThreshold: 0.5,
  minConfidence: 0.4,
  uncertaintyThreshold: 0.6,
  colorTolerance: 10,
  dimensionTolerance: 0.1,
  spacingTolerance: 5,
  includeMinorIssues: true,
  generateRecommendations: true,
  verboseExplanations: false,
};

/**
 * Classify a component comparison
 */
export function classifyComparison(
  scores: SimilarityScores | undefined,
  confidence: number,
  figmaComponent: { name: string; fingerprint: ComponentFingerprint } | undefined,
  reactComponent: { name: string; fingerprint: ComponentFingerprint } | undefined,
  options: DiffOptions = {}
): DiffClassification {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  console.log('[Classifier] Classifying comparison...');
  console.log(`[Classifier] Figma: ${figmaComponent?.name || 'N/A'}, React: ${reactComponent?.name || 'N/A'}`);
  console.log(`[Classifier] Scores:`, scores);
  console.log(`[Classifier] Confidence: ${confidence}`);
  
  // Missing in code: Figma component with no React match
  if (figmaComponent && !reactComponent) {
    console.log('[Classifier] Classification: missing_in_code');
    return 'missing_in_code';
  }
  
  // Extra in code: React component with no Figma match
  if (reactComponent && !figmaComponent) {
    console.log('[Classifier] Classification: extra_in_code');
    return 'extra_in_code';
  }
  
  // If we don't have valid scores or confidence is too low, treat as missing
  if (!scores || confidence < opts.minConfidence) {
    console.log('[Classifier] Classification: missing_in_code (low confidence)');
    return 'missing_in_code';
  }
  
  // Match: High overall score
  if (scores.overall >= opts.matchThreshold) {
    console.log('[Classifier] Classification: match');
    return 'match';
  }
  
  // Partial mismatch: Medium score
  if (scores.overall >= opts.partialThreshold) {
    console.log('[Classifier] Classification: partial_mismatch');
    return 'partial_mismatch';
  }
  
  // Below partial threshold, treat as missing
  console.log('[Classifier] Classification: missing_in_code (low similarity)');
  return 'missing_in_code';
}

/**
 * Calculate overall severity based on differences
 */
export function calculateSeverity(differences: Difference[]): DiffSeverity {
  if (differences.length === 0) {
    return 'none';
  }
  
  const severities = differences.map(d => d.severity);
  
  if (severities.includes('critical')) return 'critical';
  if (severities.includes('high')) return 'high';
  if (severities.includes('medium')) return 'medium';
  if (severities.includes('low')) return 'low';
  
  return 'none';
}

/**
 * Detect color differences
 */
export function detectColorDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const differences: Difference[] = [];
  
  // Helper to parse hex color to RGB
  const parseHex = (hex: string): { r: number; g: number; b: number } => {
    const normalized = hex.replace(/^#/, '');
    return {
      r: parseInt(normalized.substring(0, 2), 16),
      g: parseInt(normalized.substring(2, 4), 16),
      b: parseInt(normalized.substring(4, 6), 16),
    };
  };
  
  // Helper to calculate color difference
  const colorDiff = (c1: { r: number; g: number; b: number }, c2: { r: number; g: number; b: number }): number => {
    return Math.sqrt(
      Math.pow(c1.r - c2.r, 2) +
      Math.pow(c1.g - c2.g, 2) +
      Math.pow(c1.b - c2.b, 2)
    );
  };
  
  // Compare background colors
  const figmaBg = figmaFingerprint.visual.colors.background[0]?.normalized;
  const reactBg = reactFingerprint.visual.colors.background[0]?.normalized;
  
  if (figmaBg && reactBg) {
    const figmaBgRgb = parseHex(figmaBg);
    const reactBgRgb = parseHex(reactBg);
    const diff = colorDiff(figmaBgRgb, reactBgRgb);
    
    if (diff > opts.colorTolerance) {
      differences.push({
        type: 'color',
        severity: diff > 50 ? 'high' : diff > 25 ? 'medium' : 'low',
        description: 'Background color differs from design',
        expected: figmaBg,
        actual: reactBg,
        suggestion: `Update background color to match design (${figmaBg})`,
      });
    }
  }
  
  // Compare text colors
  const figmaText = figmaFingerprint.visual.colors.text[0]?.normalized;
  const reactText = reactFingerprint.visual.colors.text[0]?.normalized;
  
  if (figmaText && reactText) {
    const figmaTextRgb = parseHex(figmaText);
    const reactTextRgb = parseHex(reactText);
    const diff = colorDiff(figmaTextRgb, reactTextRgb);
    
    if (diff > opts.colorTolerance) {
      differences.push({
        type: 'color',
        severity: diff > 50 ? 'high' : diff > 25 ? 'medium' : 'low',
        description: 'Text color differs from design',
        expected: figmaText,
        actual: reactText,
        suggestion: `Update text color to match design (${figmaText})`,
      });
    }
  }
  
  return differences;
}

/**
 * Detect typography differences
 */
export function detectTypographyDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const differences: Difference[] = [];
  
  // Compare font sizes
  const figmaSize = figmaFingerprint.visual.typography.averageFontSize;
  const reactSize = reactFingerprint.visual.typography.averageFontSize;
  const sizeDiff = Math.abs(figmaSize - reactSize);
  const sizePercent = (sizeDiff / figmaSize) * 100;
  
  if (sizePercent > 10) {
    differences.push({
      type: 'typography',
      severity: sizePercent > 30 ? 'high' : sizePercent > 20 ? 'medium' : 'low',
      description: 'Font size differs from design',
      expected: `${figmaSize}px`,
      actual: `${reactSize}px`,
      suggestion: `Adjust font size to match design (${figmaSize}px)`,
    });
  }
  
  // Compare font weights
  const figmaWeight = figmaFingerprint.visual.typography.fontWeights[0];
  const reactWeight = reactFingerprint.visual.typography.fontWeights[0];
  
  if (figmaWeight && reactWeight && Math.abs(figmaWeight - reactWeight) > 100) {
    differences.push({
      type: 'typography',
      severity: 'medium',
      description: 'Font weight differs from design',
      expected: String(figmaWeight),
      actual: String(reactWeight),
      suggestion: `Update font weight to match design (${figmaWeight})`,
    });
  }
  
  return differences;
}

/**
 * Detect dimension differences
 */
export function detectDimensionDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const differences: Difference[] = [];
  
  const figmaLayout = figmaFingerprint.visual.layout;
  const reactLayout = reactFingerprint.visual.layout;
  
  // Compare widths
  const widthDiff = Math.abs(figmaLayout.width - reactLayout.width);
  const widthPercent = (widthDiff / figmaLayout.width) * 100;
  
  if (widthPercent > opts.dimensionTolerance * 100) {
    differences.push({
      type: 'dimensions',
      severity: widthPercent > 50 ? 'high' : widthPercent > 25 ? 'medium' : 'low',
      description: 'Width differs from design',
      expected: `${figmaLayout.width}px`,
      actual: `${reactLayout.width}px`,
      suggestion: `Adjust width to match design (${figmaLayout.width}px or ${widthPercent.toFixed(1)}% closer)`,
    });
  }
  
  // Compare heights
  const heightDiff = Math.abs(figmaLayout.height - reactLayout.height);
  const heightPercent = (heightDiff / figmaLayout.height) * 100;
  
  if (heightPercent > opts.dimensionTolerance * 100) {
    differences.push({
      type: 'dimensions',
      severity: heightPercent > 50 ? 'high' : heightPercent > 25 ? 'medium' : 'low',
      description: 'Height differs from design',
      expected: `${figmaLayout.height}px`,
      actual: `${reactLayout.height}px`,
      suggestion: `Adjust height to match design (${figmaLayout.height}px or ${heightPercent.toFixed(1)}% closer)`,
    });
  }
  
  return differences;
}

/**
 * Detect spacing differences
 */
export function detectSpacingDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const differences: Difference[] = [];
  
  const figmaLayout = figmaFingerprint.visual.layout;
  const reactLayout = reactFingerprint.visual.layout;
  
  // Compare padding
  const paddingDiff = Math.abs(figmaLayout.padding.average - reactLayout.padding.average);
  
  if (paddingDiff > opts.spacingTolerance) {
    differences.push({
      type: 'spacing',
      severity: paddingDiff > 20 ? 'medium' : 'low',
      description: 'Padding differs from design',
      expected: `${figmaLayout.padding.average}px`,
      actual: `${reactLayout.padding.average}px`,
      suggestion: `Adjust padding to match design (${figmaLayout.padding.average}px average)`,
    });
  }
  
  // Compare margin
  const marginDiff = Math.abs(figmaLayout.margin.average - reactLayout.margin.average);
  
  if (marginDiff > opts.spacingTolerance) {
    differences.push({
      type: 'spacing',
      severity: marginDiff > 20 ? 'medium' : 'low',
      description: 'Margin differs from design',
      expected: `${figmaLayout.margin.average}px`,
      actual: `${reactLayout.margin.average}px`,
      suggestion: `Adjust margin to match design (${figmaLayout.margin.average}px average)`,
    });
  }
  
  return differences;
}

/**
 * Detect border differences
 */
export function detectBorderDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const differences: Difference[] = [];
  
  const figmaBorders = figmaFingerprint.visual.borders;
  const reactBorders = reactFingerprint.visual.borders;
  
  // Compare border radius
  const radiusDiff = Math.abs(figmaBorders.averageRadius - reactBorders.averageRadius);
  
  if (radiusDiff > 2) {
    differences.push({
      type: 'border',
      severity: radiusDiff > 10 ? 'medium' : 'low',
      description: 'Border radius differs from design',
      expected: `${figmaBorders.averageRadius}px`,
      actual: `${reactBorders.averageRadius}px`,
      suggestion: `Update border radius to match design (${figmaBorders.averageRadius}px)`,
    });
  }
  
  // Compare border presence
  if (figmaBorders.hasBorders !== reactBorders.hasBorders) {
    differences.push({
      type: 'border',
      severity: 'medium',
      description: figmaBorders.hasBorders 
        ? 'Design has borders but implementation does not'
        : 'Implementation has borders but design does not',
      expected: figmaBorders.hasBorders ? 'has borders' : 'no borders',
      actual: reactBorders.hasBorders ? 'has borders' : 'no borders',
      suggestion: figmaBorders.hasBorders
        ? 'Add borders to match design'
        : 'Remove borders to match design',
    });
  }
  
  return differences;
}

/**
 * Detect text content differences
 */
export function detectTextDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const differences: Difference[] = [];
  
  const figmaText = figmaFingerprint.semantic.content.text.join(' ').trim();
  const reactText = reactFingerprint.semantic.content.text.join(' ').trim();
  
  if (figmaText && reactText && figmaText.toLowerCase() !== reactText.toLowerCase()) {
    differences.push({
      type: 'text_content',
      severity: 'low',
      description: 'Text content differs from design',
      expected: figmaText,
      actual: reactText,
      suggestion: `Update text content to match design: "${figmaText}"`,
    });
  }
  
  return differences;
}

/**
 * Detect role/semantic differences
 */
export function detectRoleDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  const differences: Difference[] = [];
  
  if (figmaFingerprint.semantic.role !== reactFingerprint.semantic.role) {
    differences.push({
      type: 'role',
      severity: 'high',
      description: 'Component role differs from design',
      expected: figmaFingerprint.semantic.role,
      actual: reactFingerprint.semantic.role,
      suggestion: `Ensure component behaves as a ${figmaFingerprint.semantic.role}`,
    });
  }
  
  return differences;
}

/**
 * Detect all differences between two components
 */
export function detectAllDifferences(
  figmaFingerprint: ComponentFingerprint,
  reactFingerprint: ComponentFingerprint,
  options: DiffOptions = {}
): Difference[] {
  console.log('[Classifier] Detecting all differences...');
  
  const allDifferences: Difference[] = [
    ...detectColorDifferences(figmaFingerprint, reactFingerprint, options),
    ...detectTypographyDifferences(figmaFingerprint, reactFingerprint, options),
    ...detectDimensionDifferences(figmaFingerprint, reactFingerprint, options),
    ...detectSpacingDifferences(figmaFingerprint, reactFingerprint, options),
    ...detectBorderDifferences(figmaFingerprint, reactFingerprint, options),
    ...detectTextDifferences(figmaFingerprint, reactFingerprint, options),
    ...detectRoleDifferences(figmaFingerprint, reactFingerprint, options),
  ];
  
  console.log(`[Classifier] Found ${allDifferences.length} differences`);
  
  return allDifferences;
}

