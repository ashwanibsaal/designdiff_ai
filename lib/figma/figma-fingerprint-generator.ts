/**
 * Figma Fingerprint Generator
 * Converts Figma node features into component fingerprints
 */

import crypto from 'crypto';
import type { FigmaNodeFeatures } from './figma-types';
import type { ComponentFingerprint, VisualFeatures, SemanticFeatures, ComponentRole, ElementType } from '../renderer/fingerprint-types';

/**
 * Convert Figma node type to component role
 */
function figmaTypeToRole(node: FigmaNodeFeatures): { role: ComponentRole; confidence: number } {
  const type = node.type;
  const name = node.name.toLowerCase();
  
  // Component/Instance detection
  if (type === 'COMPONENT' || type === 'INSTANCE') {
    // Try to guess role from name
    if (name.includes('button') || name.includes('btn')) {
      return { role: 'button', confidence: 0.9 };
    }
    if (name.includes('input') || name.includes('field') || name.includes('textbox')) {
      return { role: 'input', confidence: 0.9 };
    }
    if (name.includes('card')) {
      return { role: 'card', confidence: 0.9 };
    }
    if (name.includes('nav') || name.includes('menu')) {
      return { role: 'navigation', confidence: 0.85 };
    }
    if (name.includes('header') || name.includes('title')) {
      return { role: 'heading', confidence: 0.85 };
    }
    
    // Default for components/instances
    return { role: 'container', confidence: 0.7 };
  }
  
  // Text detection
  if (type === 'TEXT') {
    if (node.typography && node.typography.fontSize > 20) {
      return { role: 'heading', confidence: 0.8 };
    }
    return { role: 'text', confidence: 0.95 };
  }
  
  // Frame detection
  if (type === 'FRAME') {
    // Auto-layout frames are likely containers or cards
    if (node.layoutMode) {
      if (name.includes('button')) {
        return { role: 'button', confidence: 0.85 };
      }
      if (name.includes('card')) {
        return { role: 'card', confidence: 0.9 };
      }
      return { role: 'container', confidence: 0.75 };
    }
    
    // Frames with backgrounds might be cards
    if (node.colors.backgrounds.length > 0 && node.cornerRadius) {
      return { role: 'card', confidence: 0.7 };
    }
    
    return { role: 'container', confidence: 0.6 };
  }
  
  // Shape detection
  if (['RECTANGLE', 'ELLIPSE'].includes(type)) {
    if (node.layout.width < 50 && node.layout.height < 50) {
      return { role: 'icon', confidence: 0.7 };
    }
    return { role: 'card', confidence: 0.5 };
  }
  
  return { role: 'unknown', confidence: 0.5 };
}

/**
 * Determine element type from Figma node
 */
function figmaTypeToElementType(type: string): ElementType {
  if (type === 'TEXT') return 'text';
  if (['COMPONENT', 'INSTANCE'].includes(type)) return 'interactive';
  if (type === 'FRAME' || type === 'GROUP') return 'layout';
  return 'unknown';
}

/**
 * Generate visual features from Figma node
 */
function generateVisualFeatures(node: FigmaNodeFeatures): VisualFeatures {
  // Colors
  const allColors = [
    ...node.colors.backgrounds,
    ...node.colors.texts,
    ...node.colors.borders,
  ];
  
  const uniqueColors = Array.from(new Set(allColors));
  const colorFeatures = uniqueColors.map(color => ({
    value: color,
    normalized: color,
    frequency: allColors.filter(c => c === color).length / Math.max(allColors.length, 1),
    context: node.colors.backgrounds.includes(color) ? 'background' as const :
             node.colors.texts.includes(color) ? 'text' as const :
             'border' as const,
  }));
  
  // Typography
  const typography = node.typography ? {
    fontSizes: [node.typography.fontSize],
    fontFamilies: [node.typography.fontFamily],
    fontWeights: [node.typography.fontWeight],
    lineHeights: node.typography.lineHeight ? [node.typography.lineHeight] : [],
    averageFontSize: node.typography.fontSize,
    dominantFontFamily: node.typography.fontFamily,
  } : {
    fontSizes: [],
    fontFamilies: [],
    fontWeights: [],
    lineHeights: [],
    averageFontSize: 16,
    dominantFontFamily: 'sans-serif',
  };
  
  // Borders
  const borders = {
    radii: node.cornerRadius ? [node.cornerRadius] : [],
    widths: [],
    styles: [],
    averageRadius: node.cornerRadius || 0,
    hasBorders: node.colors.borders.length > 0,
  };
  
  // Layout
  const padding = node.padding ? {
    top: node.padding.top,
    right: node.padding.right,
    bottom: node.padding.bottom,
    left: node.padding.left,
    average: (node.padding.top + node.padding.right + node.padding.bottom + node.padding.left) / 4,
  } : {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    average: 0,
  };
  
  const layout = {
    width: node.layout.width,
    height: node.layout.height,
    aspectRatio: node.layout.width > 0 ? node.layout.width / node.layout.height : 0,
    area: node.layout.width * node.layout.height,
    padding,
    margin: {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      average: 0,
    },
  };
  
  // Complexity (simplified for Figma)
  const complexity = {
    elementCount: 1, // Single node
    nestingDepth: 1,
    uniqueColors: uniqueColors.length,
    uniqueFontSizes: typography.fontSizes.length,
    complexityScore: Math.min(100, 
      uniqueColors.length * 5 +
      (node.layoutMode ? 20 : 0) +
      (node.text ? node.text.length / 10 : 0)
    ),
  };
  
  return {
    colors: {
      primary: colorFeatures.slice(0, 5),
      background: colorFeatures.filter(c => c.context === 'background'),
      text: colorFeatures.filter(c => c.context === 'text'),
      border: colorFeatures.filter(c => c.context === 'border'),
      all: colorFeatures,
    },
    typography,
    borders,
    layout,
    complexity,
  };
}

/**
 * Generate semantic features from Figma node
 */
function generateSemanticFeatures(node: FigmaNodeFeatures): SemanticFeatures {
  const { role, confidence } = figmaTypeToRole(node);
  const elementType = figmaTypeToElementType(node.type);
  
  return {
    role,
    roleConfidence: confidence,
    content: {
      text: node.text ? [node.text] : [],
      totalTextLength: node.text?.length || 0,
      hasText: !!node.text,
      hasImages: false,
      hasInputs: role === 'input',
      hasButtons: role === 'button',
    },
    interactivity: {
      isClickable: ['button', 'link'].includes(role),
      isFormElement: role === 'input',
      hasHoverState: ['button', 'link'].includes(role),
      interactionLevel: role === 'input' ? 'high' :
                        role === 'button' ? 'medium' :
                        role === 'link' ? 'medium' : 'none',
    },
    structure: {
      htmlTag: role === 'button' ? 'button' :
               role === 'input' ? 'input' :
               role === 'text' ? 'span' :
               'div',
      elementType,
      hasChildren: false, // Simplified for Figma
      childrenCount: 0,
      isContainer: ['container', 'card'].includes(role),
    },
    patterns: {
      isCard: role === 'card',
      isButton: role === 'button',
      isInput: role === 'input',
      isNavigation: role === 'navigation',
      isHeader: role === 'heading',
      isFooter: false,
      isList: false,
    },
  };
}

/**
 * Generate vector representation for Figma node
 */
function generateVectorRepresentation(visual: VisualFeatures, semantic: SemanticFeatures): number[] {
  const vector: number[] = [];
  
  // Visual features (14 dimensions)
  vector.push(
    visual.layout.width / 1920,
    visual.layout.height / 1080,
    visual.layout.aspectRatio / 10,
    visual.typography.averageFontSize / 100,
    visual.typography.fontSizes.length / 10,
    visual.colors.all.length / 20,
    visual.complexity.uniqueColors / 20,
    visual.borders.averageRadius / 50,
    visual.borders.hasBorders ? 1 : 0,
    visual.complexity.complexityScore / 100,
    visual.complexity.elementCount / 100,
    visual.complexity.nestingDepth / 20,
    visual.layout.padding.average / 50,
    visual.layout.margin.average / 50,
  );
  
  // Semantic features (19 dimensions)
  vector.push(
    semantic.role === 'button' ? 1 : 0,
    semantic.role === 'input' ? 1 : 0,
    semantic.role === 'card' ? 1 : 0,
    semantic.role === 'text' ? 1 : 0,
    semantic.roleConfidence,
    semantic.content.hasText ? 1 : 0,
    semantic.content.hasImages ? 1 : 0,
    semantic.content.hasInputs ? 1 : 0,
    semantic.content.hasButtons ? 1 : 0,
    Math.min(1, semantic.content.totalTextLength / 1000),
    semantic.interactivity.isClickable ? 1 : 0,
    semantic.interactivity.isFormElement ? 1 : 0,
    semantic.interactivity.interactionLevel === 'high' ? 1 : 0.5,
    semantic.structure.hasChildren ? 1 : 0,
    Math.min(1, semantic.structure.childrenCount / 20),
    semantic.structure.isContainer ? 1 : 0,
    semantic.patterns.isCard ? 1 : 0,
    semantic.patterns.isButton ? 1 : 0,
    semantic.patterns.isInput ? 1 : 0,
    semantic.patterns.isList ? 1 : 0,
  );
  
  return vector;
}

/**
 * Generate fingerprint for a Figma node
 */
export function generateFigmaFingerprint(node: FigmaNodeFeatures): ComponentFingerprint {
  console.log(`\n🔍 [Figma Fingerprint] Generating fingerprint for "${node.name}"...`);
  console.log(`📦 Node type: ${node.type}`);
  
  const visual = generateVisualFeatures(node);
  const semantic = generateSemanticFeatures(node);
  
  console.log(`🎯 Detected role: ${semantic.role} (confidence: ${Math.round(semantic.roleConfidence * 100)}%)`);
  console.log(`🎨 Colors: ${visual.colors.all.length}`);
  console.log(`📐 Dimensions: ${visual.layout.width}×${visual.layout.height}`);
  
  const partialFingerprint = {
    componentName: node.name,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    visual,
    semantic,
  };
  
  // Generate hash
  const hashData = JSON.stringify({
    visual: partialFingerprint.visual,
    semantic: partialFingerprint.semantic,
    componentName: partialFingerprint.componentName,
  });
  const hash = crypto.createHash('sha256').update(hashData).digest('hex');
  
  // Generate vector
  const vectorRepresentation = generateVectorRepresentation(visual, semantic);
  
  console.log(`🔑 Hash: ${hash.substring(0, 16)}...`);
  console.log(`🔢 Vector: ${vectorRepresentation.length} dimensions`);
  console.log('✅ Fingerprint generated\n');
  
  return {
    ...partialFingerprint,
    hash,
    vectorRepresentation,
  };
}

/**
 * Generate fingerprints for multiple Figma nodes
 */
export function generateFigmaFingerprints(nodes: FigmaNodeFeatures[]): ComponentFingerprint[] {
  console.log(`\n🔍 [Batch Figma Fingerprint] Generating ${nodes.length} fingerprints...`);
  
  const fingerprints = nodes.map(node => generateFigmaFingerprint(node));
  
  console.log(`✅ Generated ${fingerprints.length} fingerprints`);
  
  return fingerprints;
}

