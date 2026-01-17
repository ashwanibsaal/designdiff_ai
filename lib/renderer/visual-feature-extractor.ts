/**
 * Visual Feature Extractor
 * Extracts visual features from rendered component DOM
 */

import type { ElementData } from './rendering-types';
import type { VisualFeatures, ColorFeature, FingerprintOptions } from './fingerprint-types';

/**
 * Parse color value to normalized hex
 */
function normalizeColor(color: string): string {
  // Handle rgb/rgba
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10);
    const g = parseInt(rgbMatch[2], 10);
    const b = parseInt(rgbMatch[3], 10);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
  }
  
  // Already hex
  if (color.startsWith('#')) {
    return color.toUpperCase();
  }
  
  // Named colors - convert common ones
  const namedColors: Record<string, string> = {
    'white': '#FFFFFF',
    'black': '#000000',
    'red': '#FF0000',
    'green': '#008000',
    'blue': '#0000FF',
    'transparent': '#00000000',
  };
  
  return namedColors[color.toLowerCase()] || color;
}

/**
 * Extract all colors from element tree
 */
function extractColors(element: ElementData, context: Record<string, ColorFeature[]> = {
  background: [],
  text: [],
  border: [],
  other: []
}): Record<string, ColorFeature[]> {
  const styles = element.computedStyles;
  
  // Background color
  if (styles.backgroundColor && styles.backgroundColor !== 'rgba(0, 0, 0, 0)') {
    const normalized = normalizeColor(styles.backgroundColor);
    context.background.push({
      value: styles.backgroundColor,
      normalized,
      frequency: 0,
      context: 'background',
    });
  }
  
  // Text color
  if (styles.color) {
    const normalized = normalizeColor(styles.color);
    context.text.push({
      value: styles.color,
      normalized,
      frequency: 0,
      context: 'text',
    });
  }
  
  // Border color
  if (styles.borderColor && styles.borderColor !== 'transparent') {
    const normalized = normalizeColor(styles.borderColor);
    context.border.push({
      value: styles.borderColor,
      normalized,
      frequency: 0,
      context: 'border',
    });
  }
  
  // Recurse through children
  element.children.forEach(child => extractColors(child, context));
  
  return context;
}

/**
 * Calculate color frequencies
 */
function calculateColorFrequencies(colors: ColorFeature[]): ColorFeature[] {
  const total = colors.length;
  const colorMap = new Map<string, ColorFeature>();
  
  colors.forEach(color => {
    const key = color.normalized;
    if (colorMap.has(key)) {
      const existing = colorMap.get(key)!;
      existing.frequency += 1;
    } else {
      colorMap.set(key, { ...color, frequency: 1 });
    }
  });
  
  // Convert counts to frequencies
  const result = Array.from(colorMap.values()).map(color => ({
    ...color,
    frequency: color.frequency / total,
  }));
  
  // Sort by frequency descending
  return result.sort((a, b) => b.frequency - a.frequency);
}

/**
 * Extract typography features
 */
function extractTypography(element: ElementData, features: {
  fontSizes: number[];
  fontFamilies: string[];
  fontWeights: number[];
  lineHeights: number[];
} = { fontSizes: [], fontFamilies: [], fontWeights: [], lineHeights: [] }): typeof features {
  const styles = element.computedStyles;
  
  // Font size
  if (styles.fontSize) {
    const size = parseFloat(styles.fontSize);
    if (!isNaN(size) && size > 0) {
      features.fontSizes.push(size);
    }
  }
  
  // Font family
  if (styles.fontFamily) {
    features.fontFamilies.push(styles.fontFamily);
  }
  
  // Font weight
  if (styles.fontWeight) {
    const weight = parseInt(styles.fontWeight, 10);
    if (!isNaN(weight)) {
      features.fontWeights.push(weight);
    }
  }
  
  // Line height
  if (styles.lineHeight) {
    const height = parseFloat(styles.lineHeight);
    if (!isNaN(height) && height > 0) {
      features.lineHeights.push(height);
    }
  }
  
  // Recurse
  element.children.forEach(child => extractTypography(child, features));
  
  return features;
}

/**
 * Extract border features
 */
function extractBorders(element: ElementData, features: {
  radii: number[];
  widths: number[];
  styles: string[];
} = { radii: [], widths: [], styles: [] }): typeof features {
  const styles = element.computedStyles;
  
  // Border radius
  if (styles.borderRadius) {
    const radius = parseFloat(styles.borderRadius);
    if (!isNaN(radius) && radius > 0) {
      features.radii.push(radius);
    }
  }
  
  // Border width
  if (styles.borderWidth) {
    const width = parseFloat(styles.borderWidth);
    if (!isNaN(width) && width > 0) {
      features.widths.push(width);
    }
  }
  
  // Border style
  if (styles.borderStyle && styles.borderStyle !== 'none') {
    features.styles.push(styles.borderStyle);
  }
  
  // Recurse
  element.children.forEach(child => extractBorders(child, features));
  
  return features;
}

/**
 * Extract padding/margin
 */
function parseSpacing(value: string): number {
  if (!value) return 0;
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
}

/**
 * Calculate element count and nesting depth
 */
function calculateComplexity(element: ElementData): { count: number; depth: number } {
  let count = 1;
  let maxDepth = 0;
  
  element.children.forEach(child => {
    const childComplexity = calculateComplexity(child);
    count += childComplexity.count;
    maxDepth = Math.max(maxDepth, childComplexity.depth);
  });
  
  return { count, depth: maxDepth + 1 };
}

/**
 * Extract all visual features from rendered component
 */
export function extractVisualFeatures(
  dom: ElementData,
  options: FingerprintOptions = {}
): VisualFeatures {
  console.log('\n🎨 [Visual Extractor] Extracting visual features...');
  
  // Extract colors
  const colorContext = extractColors(dom);
  const allColors = [
    ...colorContext.background,
    ...colorContext.text,
    ...colorContext.border,
  ];
  
  const colors = {
    primary: calculateColorFrequencies(allColors).slice(0, 5),
    background: calculateColorFrequencies(colorContext.background),
    text: calculateColorFrequencies(colorContext.text),
    border: calculateColorFrequencies(colorContext.border),
    all: calculateColorFrequencies(allColors),
  };
  
  console.log(`  🎨 Found ${colors.all.length} unique colors`);
  
  // Extract typography
  const typoData = extractTypography(dom);
  const avgFontSize = typoData.fontSizes.length > 0
    ? typoData.fontSizes.reduce((a, b) => a + b, 0) / typoData.fontSizes.length
    : 16;
  
  const fontFamilyFreq = typoData.fontFamilies.reduce((acc, family) => {
    acc[family] = (acc[family] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const dominantFontFamily = Object.entries(fontFamilyFreq)
    .sort(([, a], [, b]) => b - a)[0]?.[0] || 'sans-serif';
  
  const typography = {
    fontSizes: Array.from(new Set(typoData.fontSizes)).sort((a, b) => a - b),
    fontFamilies: Array.from(new Set(typoData.fontFamilies)),
    fontWeights: Array.from(new Set(typoData.fontWeights)).sort((a, b) => a - b),
    lineHeights: Array.from(new Set(typoData.lineHeights)).sort((a, b) => a - b),
    averageFontSize: Math.round(avgFontSize * 100) / 100,
    dominantFontFamily,
  };
  
  console.log(`  📝 Typography: ${typography.fontSizes.length} font sizes, avg ${typography.averageFontSize}px`);
  
  // Extract borders
  const borderData = extractBorders(dom);
  const avgRadius = borderData.radii.length > 0
    ? borderData.radii.reduce((a, b) => a + b, 0) / borderData.radii.length
    : 0;
  
  const borders = {
    radii: Array.from(new Set(borderData.radii)).sort((a, b) => a - b),
    widths: Array.from(new Set(borderData.widths)).sort((a, b) => a - b),
    styles: Array.from(new Set(borderData.styles)),
    averageRadius: Math.round(avgRadius * 100) / 100,
    hasBorders: borderData.widths.length > 0,
  };
  
  console.log(`  🔲 Borders: ${borders.hasBorders ? 'yes' : 'no'}, avg radius ${borders.averageRadius}px`);
  
  // Layout & dimensions
  const styles = dom.computedStyles;
  const bbox = dom.boundingBox;
  
  const layout = {
    width: Math.round(bbox.width * 100) / 100,
    height: Math.round(bbox.height * 100) / 100,
    aspectRatio: bbox.width > 0 ? Math.round((bbox.width / bbox.height) * 100) / 100 : 0,
    area: Math.round(bbox.width * bbox.height),
    padding: {
      top: parseSpacing(styles.paddingTop || '0'),
      right: parseSpacing(styles.paddingRight || '0'),
      bottom: parseSpacing(styles.paddingBottom || '0'),
      left: parseSpacing(styles.paddingLeft || '0'),
      average: 0,
    },
    margin: {
      top: parseSpacing(styles.marginTop || '0'),
      right: parseSpacing(styles.marginRight || '0'),
      bottom: parseSpacing(styles.marginBottom || '0'),
      left: parseSpacing(styles.marginLeft || '0'),
      average: 0,
    },
  };
  
  layout.padding.average = (layout.padding.top + layout.padding.right + layout.padding.bottom + layout.padding.left) / 4;
  layout.margin.average = (layout.margin.top + layout.margin.right + layout.margin.bottom + layout.margin.left) / 4;
  
  console.log(`  📐 Layout: ${layout.width}×${layout.height}px (${layout.area}px²)`);
  
  // Complexity
  const complexityData = calculateComplexity(dom);
  const uniqueColors = colors.all.length;
  const uniqueFontSizes = typography.fontSizes.length;
  
  // Complexity score (0-100)
  const complexityScore = Math.min(100, Math.round(
    (complexityData.count * 2) +
    (complexityData.depth * 5) +
    (uniqueColors * 3) +
    (uniqueFontSizes * 4)
  ));
  
  const complexity = {
    elementCount: complexityData.count,
    nestingDepth: complexityData.depth,
    uniqueColors,
    uniqueFontSizes,
    complexityScore,
  };
  
  console.log(`  🧩 Complexity: ${complexity.elementCount} elements, depth ${complexity.nestingDepth}, score ${complexity.complexityScore}/100`);
  console.log('✅ Visual feature extraction complete');
  
  return {
    colors,
    typography,
    borders,
    layout,
    complexity,
  };
}

