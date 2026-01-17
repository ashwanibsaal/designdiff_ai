/**
 * AST (Abstract Syntax Tree) Module
 * 
 * This module handles parsing and transformation of design structures
 * into abstract syntax trees for analysis and comparison.
 */

// Type definitions
export * from './types';
export * from './analyzer-types';

// File extraction utilities
export {
  createTempDirectory,
  extractZipFile,
  saveUploadedFiles,
  processUploadedFiles,
  cleanupTempDirectory,
  getFileInfo,
  readFileContent,
} from './file-extractor';

// File walker utilities
export {
  walkDirectory,
  filterFilesByExtension,
  groupFilesByExtension,
  getFileStatistics,
} from './file-walker';

// Cleanup manager
export { cleanupManager } from './cleanup-manager';

// Parser utilities
export {
  parseCode,
  isTypeScript,
  isJSX,
  getPluginsForFile,
} from './parser';

// Component analyzer
export {
  analyzeReactComponent,
  analyzeReactFile,
  containsReactComponents,
  getComponentNames,
} from './component-analyzer';

// Component detection
export {
  findComponents,
  detectFunctionComponent,
  detectArrowComponent,
  detectClassComponent,
} from './component-detector';

// Props extraction
export {
  extractProps,
  extractPropsFromParams,
  extractPropsFromClass,
} from './props-extractor';

// JSX analysis
export {
  extractJSXTree,
  extractJSXComponents,
} from './jsx-analyzer';

// Import analysis
export {
  extractImports,
  getReactImports,
  getComponentImports,
  getImportedComponentNames,
  isModuleImported,
  getImportForIdentifier,
} from './import-analyzer';

// Hooks extraction
export {
  extractHooks,
  groupHooksByType,
  getHookStatistics,
} from './hooks-extractor';

// Prop inference
export {
  inferProps,
  inferSimpleProps,
  generateMockProps,
  validateProps,
} from './prop-inference';

export {
  generateMockValue,
  resetSeed,
} from './mock-generators';

export * from './prop-inference-types';

// Dependency stubbing
export {
  generateStubComponent,
  generateDefaultStub,
  generateModuleStub,
  analyzeDependencies,
  generateStubRegistry,
  generateErrorBoundary,
} from './dependency-stub-generator';

export * from './dependency-stub-types';

