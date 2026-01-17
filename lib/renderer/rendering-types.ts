/**
 * Rendering Pipeline Type Definitions
 */

export interface RenderingOptions {
  width?: number;
  height?: number;
  timeout?: number;
  waitForStyles?: boolean;
  captureScreenshot?: boolean;
  captureStyles?: boolean;
  captureBoundingBoxes?: boolean;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ComputedStyles {
  [property: string]: string;
}

export interface ElementData {
  tag: string;
  id?: string;
  className?: string;
  text?: string;
  boundingBox: BoundingBox;
  computedStyles: ComputedStyles;
  children: ElementData[];
}

export interface RenderResult {
  success: boolean;
  componentName: string;
  screenshot?: string; // Base64 encoded
  dom: ElementData;
  errors: string[];
  warnings: string[];
  renderTime: number;
}

export interface MockProvider {
  name: string;
  code: string;
  required: boolean;
}

export interface ComponentBundle {
  componentCode: string;
  mockProps: Record<string, any>;
  providers: MockProvider[];
  stubs: string;
}

