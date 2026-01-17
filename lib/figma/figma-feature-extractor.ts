/**
 * Figma Feature Extractor
 * Extracts visual features from Figma nodes
 */

import type { FigmaNode, FigmaColor, Paint, FrameNode, TextNode, VectorNode, FigmaNodeFeatures } from './figma-types';

/**
 * Convert Figma color to hex
 */
function figmaColorToHex(color: FigmaColor): string {
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}

/**
 * Extract colors from paints
 */
function extractColorsFromPaints(paints?: Paint[]): string[] {
  if (!paints) return [];
  
  const colors: string[] = [];
  
  paints.forEach(paint => {
    if (paint.visible !== false && paint.type === 'SOLID' && paint.color) {
      colors.push(figmaColorToHex(paint.color));
    }
  });
  
  return colors;
}

/**
 * Check if node should be processed (meaningful nodes only)
 */
function shouldProcessNode(node: FigmaNode): boolean {
  // Skip document and canvas nodes
  if (node.type === 'DOCUMENT' || node.type === 'CANVAS') {
    return false;
  }
  
  // Skip invisible nodes
  if (node.visible === false) {
    return false;
  }
  
  // Process frames, groups, components, instances
  if (['FRAME', 'GROUP', 'COMPONENT', 'INSTANCE', 'COMPONENT_SET'].includes(node.type)) {
    return true;
  }
  
  // Process text nodes
  if (node.type === 'TEXT') {
    return true;
  }
  
  // Process shapes with fills or strokes
  if (['RECTANGLE', 'ELLIPSE', 'VECTOR', 'STAR', 'LINE', 'REGULAR_POLYGON'].includes(node.type)) {
    const vectorNode = node as VectorNode;
    if (vectorNode.fills?.length || vectorNode.strokes?.length) {
      return true;
    }
  }
  
  return false;
}

/**
 * Extract features from a single Figma node
 */
function extractNodeFeatures(node: FigmaNode): FigmaNodeFeatures | null {
  if (!shouldProcessNode(node)) {
    return null;
  }
  
  const features: FigmaNodeFeatures = {
    id: node.id,
    name: node.name,
    type: node.type,
    colors: {
      backgrounds: [],
      texts: [],
      borders: [],
    },
    layout: {
      width: 0,
      height: 0,
      x: 0,
      y: 0,
    },
  };
  
  // Extract layout info
  if ('absoluteBoundingBox' in node && node.absoluteBoundingBox) {
    features.layout = {
      width: node.absoluteBoundingBox.width,
      height: node.absoluteBoundingBox.height,
      x: node.absoluteBoundingBox.x,
      y: node.absoluteBoundingBox.y,
    };
  }
  
  // Handle frame/group nodes
  if (['FRAME', 'GROUP', 'COMPONENT', 'INSTANCE'].includes(node.type)) {
    const frameNode = node as FrameNode;
    
    // Background colors
    if (frameNode.fills) {
      features.colors.backgrounds = extractColorsFromPaints(frameNode.fills);
    }
    
    // Border colors
    if (frameNode.strokes) {
      features.colors.borders = extractColorsFromPaints(frameNode.strokes);
    }
    
    // Corner radius
    if (frameNode.cornerRadius) {
      features.cornerRadius = frameNode.cornerRadius;
    }
    
    // Auto-layout
    if (frameNode.layoutMode && frameNode.layoutMode !== 'NONE') {
      features.layoutMode = frameNode.layoutMode;
      features.itemSpacing = frameNode.itemSpacing;
      features.padding = {
        top: frameNode.paddingTop || 0,
        right: frameNode.paddingRight || 0,
        bottom: frameNode.paddingBottom || 0,
        left: frameNode.paddingLeft || 0,
      };
    }
  }
  
  // Handle text nodes
  if (node.type === 'TEXT') {
    const textNode = node as TextNode;
    
    features.text = textNode.characters;
    
    // Typography
    if (textNode.style) {
      features.typography = {
        fontFamily: textNode.style.fontFamily,
        fontSize: textNode.style.fontSize,
        fontWeight: textNode.style.fontWeight,
        lineHeight: textNode.style.lineHeightPx,
      };
    }
    
    // Text colors
    if (textNode.fills) {
      features.colors.texts = extractColorsFromPaints(textNode.fills);
    }
  }
  
  // Handle vector/shape nodes
  if (['RECTANGLE', 'ELLIPSE', 'VECTOR', 'STAR', 'LINE', 'REGULAR_POLYGON'].includes(node.type)) {
    const vectorNode = node as VectorNode;
    
    // Fill colors
    if (vectorNode.fills) {
      features.colors.backgrounds = extractColorsFromPaints(vectorNode.fills);
    }
    
    // Stroke colors
    if (vectorNode.strokes) {
      features.colors.borders = extractColorsFromPaints(vectorNode.strokes);
    }
    
    // Corner radius
    if (vectorNode.cornerRadius) {
      features.cornerRadius = vectorNode.cornerRadius;
    }
  }
  
  return features;
}

/**
 * Recursively traverse and extract features from all nodes
 */
function traverseAndExtract(node: FigmaNode, features: FigmaNodeFeatures[] = []): FigmaNodeFeatures[] {
  // Extract features from current node
  const nodeFeatures = extractNodeFeatures(node);
  if (nodeFeatures) {
    features.push(nodeFeatures);
  }
  
  // Traverse children
  if ('children' in node && node.children) {
    node.children.forEach(child => {
      traverseAndExtract(child, features);
    });
  }
  
  return features;
}

/**
 * Extract features from all nodes in a Figma file
 */
export function extractFigmaFeatures(document: FigmaNode): FigmaNodeFeatures[] {
  console.log('\n🔍 [Figma Extractor] Extracting features from Figma nodes...');
  console.log('⏰ Time:', new Date().toISOString());
  
  const features = traverseAndExtract(document);
  
  console.log('✅ Feature extraction complete');
  console.log(`📊 Processed ${features.length} meaningful nodes`);
  
  // Statistics
  const stats = {
    frames: features.filter(f => f.type === 'FRAME').length,
    text: features.filter(f => f.type === 'TEXT').length,
    components: features.filter(f => f.type === 'COMPONENT').length,
    instances: features.filter(f => f.type === 'INSTANCE').length,
    shapes: features.filter(f => ['RECTANGLE', 'ELLIPSE', 'VECTOR'].includes(f.type)).length,
  };
  
  console.log('📈 Node type breakdown:');
  console.log(`  • Frames: ${stats.frames}`);
  console.log(`  • Text nodes: ${stats.text}`);
  console.log(`  • Components: ${stats.components}`);
  console.log(`  • Instances: ${stats.instances}`);
  console.log(`  • Shapes: ${stats.shapes}`);
  
  // Color statistics
  const allColors = new Set<string>();
  features.forEach(f => {
    f.colors.backgrounds.forEach(c => allColors.add(c));
    f.colors.texts.forEach(c => allColors.add(c));
    f.colors.borders.forEach(c => allColors.add(c));
  });
  
  console.log(`🎨 Unique colors found: ${allColors.size}`);
  
  return features;
}

/**
 * Filter meaningful nodes for fingerprinting
 * Focuses on UI components, not individual shapes
 */
export function filterMeaningfulNodes(features: FigmaNodeFeatures[]): FigmaNodeFeatures[] {
  console.log('\n🔍 [Figma Extractor] Filtering meaningful nodes...');
  
  const meaningful = features.filter(feature => {
    // Always include components and instances
    if (['COMPONENT', 'INSTANCE'].includes(feature.type)) {
      return true;
    }
    
    // Include frames with auto-layout (likely UI components)
    if (feature.type === 'FRAME' && feature.layoutMode) {
      return true;
    }
    
    // Include text nodes with content
    if (feature.type === 'TEXT' && feature.text && feature.text.trim().length > 0) {
      return true;
    }
    
    // Include frames with backgrounds and reasonable size
    if (feature.type === 'FRAME') {
      const hasBackground = feature.colors.backgrounds.length > 0;
      const hasReasonableSize = feature.layout.width > 10 && feature.layout.height > 10;
      const hasContent = feature.colors.texts.length > 0 || feature.colors.borders.length > 0;
      
      if (hasBackground && hasReasonableSize) {
        return true;
      }
      
      if (hasContent && hasReasonableSize) {
        return true;
      }
    }
    
    // Include shapes with both fill and reasonable size
    if (['RECTANGLE', 'ELLIPSE'].includes(feature.type)) {
      const hasFill = feature.colors.backgrounds.length > 0;
      const hasReasonableSize = feature.layout.width > 10 && feature.layout.height > 10;
      
      if (hasFill && hasReasonableSize) {
        return true;
      }
    }
    
    return false;
  });
  
  console.log(`✅ Filtered to ${meaningful.length} meaningful nodes (from ${features.length})`);
  console.log(`📉 Skipped ${features.length - meaningful.length} nodes`);
  
  return meaningful;
}

