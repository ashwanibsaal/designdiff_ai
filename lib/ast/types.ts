/**
 * Type definitions for AST module
 */

export interface ParsedFile {
  path: string;
  relativePath: string;
  name: string;
  extension: string;
  size: number;
  content?: string;
}

export interface FileWalkerOptions {
  extensions?: string[];
  ignorePatterns?: string[];
  maxDepth?: number;
  includeContent?: boolean;
}

export interface ExtractionResult {
  files: ParsedFile[];
  totalFiles: number;
  totalSize: number;
  extractionPath: string;
}

export const REACT_FILE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
export const STYLE_FILE_EXTENSIONS = ['.css', '.scss', '.sass', '.less'];
export const ALL_SUPPORTED_EXTENSIONS = [
  ...REACT_FILE_EXTENSIONS,
  ...STYLE_FILE_EXTENSIONS,
];

export const DEFAULT_IGNORE_PATTERNS = [
  'node_modules',
  'dist',
  'build',
  '.next',
  'out',
  'coverage',
  '.git',
  '.cache',
  'tmp',
  'temp',
  '__pycache__',
  '.DS_Store',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
];

