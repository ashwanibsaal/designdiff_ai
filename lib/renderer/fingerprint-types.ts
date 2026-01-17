/**
 * Component Fingerprint Type Definitions
 * Defines the structure for component visual and semantic fingerprints
 */

export interface ColorFeature {
  value: string;           // RGB/RGBA/Hex value
  normalized: string;      // Normalized hex value
  frequency: number;       // How often this color appears (0-1)
  context: 'background' | 'text' | 'border' | 'other';
}

export interface VisualFeatures {
  // Color palette
  colors: {
    primary: ColorFeature[];
    background: ColorFeature[];
    text: ColorFeature[];
    border: ColorFeature[];
    all: ColorFeature[];
  };
  
  // Typography
  typography: {
    fontSizes: number[];         // All font sizes found (px)
    fontFamilies: string[];      // All font families
    fontWeights: number[];       // All font weights
    lineHeights: number[];       // All line heights
    averageFontSize: number;
    dominantFontFamily: string;
  };
  
  // Border & shape
  borders: {
    radii: number[];             // All border radius values (px)
    widths: number[];            // All border widths (px)
    styles: string[];            // Border styles (solid, dashed, etc.)
    averageRadius: number;
    hasBorders: boolean;
  };
  
  // Layout & dimensions
  layout: {
    width: number;
    height: number;
    aspectRatio: number;
    area: number;
    padding: {
      top: number;
      right: number;
      bottom: number;
      left: number;
      average: number;
    };
    margin: {
      top: number;
      right: number;
      bottom: number;
      left: number;
      average: number;
    };
  };
  
  // Visual complexity
  complexity: {
    elementCount: number;
    nestingDepth: number;
    uniqueColors: number;
    uniqueFontSizes: number;
    complexityScore: number;     // 0-100
  };
}

export interface SemanticFeatures {
  // Component classification
  role: ComponentRole;
  roleConfidence: number;        // 0-1
  
  // Content
  content: {
    text: string[];              // All text content
    totalTextLength: number;
    hasText: boolean;
    hasImages: boolean;
    hasInputs: boolean;
    hasButtons: boolean;
  };
  
  // Interaction
  interactivity: {
    isClickable: boolean;
    isFormElement: boolean;
    hasHoverState: boolean;
    interactionLevel: 'none' | 'low' | 'medium' | 'high';
  };
  
  // Structure
  structure: {
    htmlTag: string;
    elementType: ElementType;
    hasChildren: boolean;
    childrenCount: number;
    isContainer: boolean;
  };
  
  // Semantic patterns
  patterns: {
    isCard: boolean;
    isButton: boolean;
    isInput: boolean;
    isNavigation: boolean;
    isHeader: boolean;
    isFooter: boolean;
    isList: boolean;
  };
}

export type ComponentRole = 
  | 'button'
  | 'input'
  | 'text'
  | 'heading'
  | 'card'
  | 'container'
  | 'list'
  | 'navigation'
  | 'form'
  | 'image'
  | 'icon'
  | 'link'
  | 'unknown';

export type ElementType =
  | 'interactive'
  | 'content'
  | 'layout'
  | 'media'
  | 'form'
  | 'text'
  | 'unknown';

export interface ComponentFingerprint {
  // Metadata
  componentName: string;
  timestamp: string;
  version: string;              // Fingerprint schema version
  
  // Features
  visual: VisualFeatures;
  semantic: SemanticFeatures;
  
  // Normalized hash
  hash: string;                  // Unique fingerprint hash
  
  // Similarity helpers
  vectorRepresentation: number[]; // Numerical vector for ML/comparison
}

export interface FingerprintOptions {
  includeText?: boolean;         // Include text content (default: true)
  normalizeColors?: boolean;     // Normalize similar colors (default: true)
  colorTolerance?: number;       // Color similarity tolerance (default: 10)
  minElementSize?: number;       // Minimum element size to consider (default: 1)
}

export interface FingerprintComparison {
  fingerprint1: string;          // Component 1 name
  fingerprint2: string;          // Component 2 name
  similarity: number;            // Overall similarity (0-1)
  visualSimilarity: number;      // Visual feature similarity (0-1)
  semanticSimilarity: number;    // Semantic feature similarity (0-1)
  differences: {
    visual: string[];
    semantic: string[];
  };
  score: number;                 // Weighted similarity score (0-100)
}

