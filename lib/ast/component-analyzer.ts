/**
 * React Component Analyzer
 * Main module that ties all analysis utilities together
 */

import * as t from '@babel/types';
import { parseCode } from './parser';
import { findComponents } from './component-detector';
import { extractProps } from './props-extractor';
import { extractJSXTree, extractJSXComponents } from './jsx-analyzer';
import { extractImports, getImportedComponentNames } from './import-analyzer';
import { extractHooks } from './hooks-extractor';
import type {
  ComponentAnalysis,
  FileAnalysis,
  AnalysisOptions,
  ComponentDetectionResult,
} from './analyzer-types';

/**
 * Analyze a single component from detection result
 */
function analyzeComponent(
  detection: ComponentDetectionResult,
  options: AnalysisOptions = {}
): ComponentAnalysis {
  const { includeSourceCode = false, extractHooks: shouldExtractHooks = true } = options;

  // Extract props
  const props = extractProps(detection.node, detection.type);

  // Extract JSX tree
  const jsxTree = extractJSXTree(detection.node);

  // Extract hooks (if enabled and not a class component)
  const hooks =
    shouldExtractHooks && detection.type !== 'class'
      ? extractHooks(detection.node)
      : [];

  // Get imported components used in JSX
  const jsxComponents = extractJSXComponents(jsxTree);

  // Build the analysis result
  const analysis: ComponentAnalysis = {
    name: detection.name,
    props,
    jsxTree,
    imports: [], // Will be populated by file-level analysis
    exportType: detection.exportType,
    componentType: detection.type,
    hooks,
  };

  if (includeSourceCode) {
    // In a real implementation, you'd extract the source code for this component
    // For now, we'll leave it undefined
    analysis.sourceCode = undefined;
  }

  return analysis;
}

/**
 * Analyze React component from source code
 */
export function analyzeReactComponent(
  sourceCode: string,
  options: AnalysisOptions = {}
): ComponentAnalysis | null {
  try {
    const ast = parseCode(sourceCode, {
      sourceType: 'module',
    });

    const components = findComponents(ast);

    if (components.length === 0) {
      return null;
    }

    // Return the first component found
    const detection = components[0];
    const analysis = analyzeComponent(detection, options);

    // Extract imports
    const imports = extractImports(ast);
    analysis.imports = imports;

    return analysis;
  } catch (error) {
    throw new Error(
      `Failed to analyze component: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Analyze all components in a file
 */
export function analyzeReactFile(
  sourceCode: string,
  filePath: string = 'unknown',
  options: AnalysisOptions = {}
): FileAnalysis {
  const result: FileAnalysis = {
    filePath,
    components: [],
    imports: [],
    exports: [],
    errors: [],
  };

  try {
    const ast = parseCode(sourceCode, {
      sourceType: 'module',
    });

    // Extract imports
    result.imports = extractImports(ast);
    const importedComponentNames = getImportedComponentNames(result.imports);

    // Find and analyze all components
    const detections = findComponents(ast);

    detections.forEach((detection) => {
      try {
        const analysis = analyzeComponent(detection, options);
        analysis.imports = result.imports;
        result.components.push(analysis);

        // Track exports
        if (detection.exportType !== 'none') {
          result.exports.push({
            name: detection.name,
            type: detection.exportType,
            isComponent: true,
          });
        }
      } catch (error) {
        result.errors.push({
          message: `Failed to analyze component ${detection.name}: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`,
        });
      }
    });

    // Mark which imported components are actually used
    result.components.forEach((component) => {
      if (component.jsxTree) {
        const usedComponents = extractJSXComponents(component.jsxTree);
        // Filter imports to only include those actually used
        component.imports = result.imports.filter((imp) =>
          imp.specifiers.some((spec) => usedComponents.includes(spec.local))
        );
      }
    });
  } catch (error) {
    result.errors.push({
      message: `Failed to parse file: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    });
  }

  return result;
}

/**
 * Quick analysis - just check if file contains React components
 */
export function containsReactComponents(sourceCode: string): boolean {
  try {
    const ast = parseCode(sourceCode, { sourceType: 'module' });
    const components = findComponents(ast);
    return components.length > 0;
  } catch {
    return false;
  }
}

/**
 * Get component names from source code
 */
export function getComponentNames(sourceCode: string): string[] {
  try {
    const ast = parseCode(sourceCode, { sourceType: 'module' });
    const components = findComponents(ast);
    return components.map((c) => c.name);
  } catch {
    return [];
  }
}

