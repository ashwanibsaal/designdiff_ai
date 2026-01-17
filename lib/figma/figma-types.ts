/**
 * Figma API Type Definitions
 * Based on Figma REST API v1
 */

// Basic types
export interface FigmaColor {
  r: number; // 0-1
  g: number; // 0-1
  b: number; // 0-1
  a: number; // 0-1
}

export interface FigmaVector {
  x: number;
  y: number;
}

export interface FigmaRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Paint types
export type PaintType = 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'GRADIENT_ANGULAR' | 'GRADIENT_DIAMOND' | 'IMAGE' | 'EMOJI';

export interface Paint {
  type: PaintType;
  visible?: boolean;
  opacity?: number;
  color?: FigmaColor;
  blendMode?: string;
}

// Typography
export interface TypeStyle {
  fontFamily: string;
  fontPostScriptName?: string;
  fontWeight: number;
  fontSize: number;
  textAlignHorizontal?: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';
  textAlignVertical?: 'TOP' | 'CENTER' | 'BOTTOM';
  letterSpacing?: number;
  lineHeightPx?: number;
  lineHeightPercent?: number;
  lineHeightUnit?: 'PIXELS' | 'FONT_SIZE_%' | 'INTRINSIC_%';
}

// Effects
export interface Effect {
  type: 'INNER_SHADOW' | 'DROP_SHADOW' | 'LAYER_BLUR' | 'BACKGROUND_BLUR';
  visible?: boolean;
  radius?: number;
  color?: FigmaColor;
  offset?: FigmaVector;
  blendMode?: string;
}

// Layout
export interface LayoutConstraint {
  vertical: 'TOP' | 'BOTTOM' | 'CENTER' | 'TOP_BOTTOM' | 'SCALE';
  horizontal: 'LEFT' | 'RIGHT' | 'CENTER' | 'LEFT_RIGHT' | 'SCALE';
}

export interface LayoutGrid {
  pattern: 'COLUMNS' | 'ROWS' | 'GRID';
  sectionSize?: number;
  visible?: boolean;
  color?: FigmaColor;
  alignment?: 'MIN' | 'CENTER' | 'MAX' | 'STRETCH';
  gutterSize?: number;
  offset?: number;
  count?: number;
}

// Node types
export type NodeType =
  | 'DOCUMENT'
  | 'CANVAS'
  | 'FRAME'
  | 'GROUP'
  | 'VECTOR'
  | 'BOOLEAN_OPERATION'
  | 'STAR'
  | 'LINE'
  | 'ELLIPSE'
  | 'REGULAR_POLYGON'
  | 'RECTANGLE'
  | 'TEXT'
  | 'SLICE'
  | 'COMPONENT'
  | 'COMPONENT_SET'
  | 'INSTANCE'
  | 'STICKY'
  | 'SHAPE_WITH_TEXT';

// Base node interface
export interface BaseNode {
  id: string;
  name: string;
  type: NodeType;
  visible?: boolean;
  pluginData?: Record<string, string>;
}

// Node with children
export interface NodeWithChildren extends BaseNode {
  children?: FigmaNode[];
}

// Frame/Group node
export interface FrameNode extends NodeWithChildren {
  type: 'FRAME' | 'GROUP' | 'COMPONENT' | 'COMPONENT_SET' | 'INSTANCE';
  backgroundColor?: FigmaColor;
  absoluteBoundingBox?: FigmaRectangle;
  size?: FigmaVector;
  clipsContent?: boolean;
  layoutMode?: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
  primaryAxisSizingMode?: 'FIXED' | 'AUTO';
  counterAxisSizingMode?: 'FIXED' | 'AUTO';
  primaryAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  counterAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX';
  paddingLeft?: number;
  paddingRight?: number;
  paddingTop?: number;
  paddingBottom?: number;
  itemSpacing?: number;
  layoutGrids?: LayoutGrid[];
  effects?: Effect[];
  fills?: Paint[];
  strokes?: Paint[];
  strokeWeight?: number;
  strokeAlign?: 'INSIDE' | 'OUTSIDE' | 'CENTER';
  cornerRadius?: number;
  constraints?: LayoutConstraint;
}

// Text node
export interface TextNode extends BaseNode {
  type: 'TEXT';
  characters: string;
  style?: TypeStyle;
  characterStyleOverrides?: number[];
  styleOverrideTable?: Record<string, TypeStyle>;
  absoluteBoundingBox?: FigmaRectangle;
  fills?: Paint[];
  strokes?: Paint[];
  strokeWeight?: number;
  effects?: Effect[];
}

// Vector node (shapes)
export interface VectorNode extends BaseNode {
  type: 'VECTOR' | 'RECTANGLE' | 'ELLIPSE' | 'STAR' | 'LINE' | 'REGULAR_POLYGON';
  absoluteBoundingBox?: FigmaRectangle;
  fills?: Paint[];
  strokes?: Paint[];
  strokeWeight?: number;
  cornerRadius?: number;
  effects?: Effect[];
}

// Union of all node types
export type FigmaNode = FrameNode | TextNode | VectorNode | NodeWithChildren;

// API response types
export interface FigmaFile {
  document: FigmaNode;
  components: Record<string, Component>;
  schemaVersion: number;
  styles: Record<string, Style>;
  name: string;
  lastModified: string;
  thumbnailUrl: string;
  version: string;
}

export interface Component {
  key: string;
  name: string;
  description: string;
}

export interface Style {
  key: string;
  name: string;
  styleType: 'FILL' | 'TEXT' | 'EFFECT' | 'GRID';
}

// Our processed types
export interface FigmaNodeFeatures {
  id: string;
  name: string;
  type: NodeType;
  
  // Visual features
  colors: {
    backgrounds: string[];
    texts: string[];
    borders: string[];
  };
  
  // Typography
  typography?: {
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    lineHeight?: number;
  };
  
  // Text content
  text?: string;
  
  // Layout
  layout: {
    width: number;
    height: number;
    x: number;
    y: number;
  };
  
  // Shape properties
  cornerRadius?: number;
  
  // Auto-layout properties
  layoutMode?: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
  padding?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  itemSpacing?: number;
}

export interface FigmaFileInfo {
  fileKey: string;
  fileName: string;
  lastModified: string;
  version: string;
  thumbnailUrl: string;
}

export interface FigmaExtractionResult {
  fileInfo: FigmaFileInfo;
  nodes: FigmaNodeFeatures[];
  totalNodes: number;
  processedNodes: number;
  skippedNodes: number;
}

