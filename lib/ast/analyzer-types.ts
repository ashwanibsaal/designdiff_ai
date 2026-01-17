/**
 * AST Analyzer Type Definitions
 */

import type * as t from '@babel/types';

/**
 * Normalized React component structure
 */
export interface ComponentAnalysis {
  name: string;
  props: PropInfo[];
  jsxTree: JSXTreeNode | null;
  imports: ImportInfo[];
  exportType: 'default' | 'named' | 'none';
  componentType: 'function' | 'arrow' | 'class' | 'unknown';
  hooks: HookInfo[];
  sourceCode?: string;
}

/**
 * Prop information
 */
export interface PropInfo {
  name: string;
  type?: string;
  required: boolean;
  defaultValue?: string;
  destructured: boolean;
}

/**
 * Import information
 */
export interface ImportInfo {
  source: string;
  specifiers: ImportSpecifier[];
  importType: 'default' | 'named' | 'namespace' | 'side-effect';
}

export interface ImportSpecifier {
  local: string;
  imported?: string;
  isTypeOnly?: boolean;
}

/**
 * Hook usage information
 */
export interface HookInfo {
  name: string;
  arguments: string[];
  line?: number;
}

/**
 * Normalized JSX tree structure
 */
export interface JSXTreeNode {
  type: 'element' | 'fragment' | 'text' | 'expression';
  name?: string;
  attributes?: JSXAttribute[];
  children?: JSXTreeNode[];
  value?: string;
  selfClosing?: boolean;
}

export interface JSXAttribute {
  name: string;
  value?: string | JSXTreeNode;
  isSpread?: boolean;
}

/**
 * Component detection result
 */
export interface ComponentDetectionResult {
  isComponent: boolean;
  name: string;
  node: t.Node;
  type: 'function' | 'arrow' | 'class';
  exportType: 'default' | 'named' | 'none';
}

/**
 * Parser options
 */
export interface ParserOptions {
  sourceType?: 'module' | 'script';
  plugins?: string[];
  allowReturnOutsideFunction?: boolean;
  extractHooks?: boolean;
  extractComments?: boolean;
}

/**
 * Analysis options
 */
export interface AnalysisOptions {
  includeSourceCode?: boolean;
  extractHooks?: boolean;
  followImports?: boolean;
  maxDepth?: number;
}

/**
 * Multiple components analysis result
 */
export interface FileAnalysis {
  filePath: string;
  components: ComponentAnalysis[];
  imports: ImportInfo[];
  exports: ExportInfo[];
  errors: AnalysisError[];
}

export interface ExportInfo {
  name: string;
  type: 'default' | 'named';
  isComponent: boolean;
}

export interface AnalysisError {
  message: string;
  line?: number;
  column?: number;
  code?: string;
}

