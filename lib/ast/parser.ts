/**
 * Babel Parser Wrapper
 * Provides parsing utilities for JavaScript/TypeScript/React code
 */

import { parse, ParserPlugin } from '@babel/parser';
import type { File } from '@babel/types';
import type { ParserOptions } from './analyzer-types';

/**
 * Default parser plugins for React/TypeScript
 */
const DEFAULT_PLUGINS: ParserPlugin[] = [
  'jsx',
  'typescript',
  ['decorators', { decoratorsBeforeExport: true }],
  'classProperties',
  'dynamicImport',
  'exportDefaultFrom',
  'exportNamespaceFrom',
  'functionBind',
  'importMeta',
  'nullishCoalescingOperator',
  'objectRestSpread',
  'optionalCatchBinding',
  'optionalChaining',
];

/**
 * Parse source code into a Babel AST
 */
export function parseCode(
  sourceCode: string,
  options: ParserOptions = {}
): File {
  const {
    sourceType = 'module',
    plugins,
    allowReturnOutsideFunction = true,
  } = options;

  try {
    return parse(sourceCode, {
      sourceType,
      plugins: (plugins || DEFAULT_PLUGINS) as ParserPlugin[],
      allowReturnOutsideFunction,
      errorRecovery: true,
    });
  } catch (error) {
    throw new Error(
      `Failed to parse source code: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Check if the code is TypeScript
 */
export function isTypeScript(filePath: string): boolean {
  return /\.tsx?$/.test(filePath);
}

/**
 * Check if the code is JSX/TSX
 */
export function isJSX(filePath: string): boolean {
  return /\.(jsx|tsx)$/.test(filePath);
}

/**
 * Get appropriate plugins based on file extension
 */
export function getPluginsForFile(filePath: string): ParserPlugin[] {
  const plugins: ParserPlugin[] = [...DEFAULT_PLUGINS];

  if (!isTypeScript(filePath)) {
    // Remove TypeScript plugin for JS files
    const tsIndex = plugins.findIndex(p => p === 'typescript');
    if (tsIndex > -1) {
      plugins.splice(tsIndex, 1);
    }
  }

  return plugins;
}

