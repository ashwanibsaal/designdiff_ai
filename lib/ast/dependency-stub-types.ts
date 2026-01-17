/**
 * Dependency Stubbing Type Definitions
 */

export interface StubComponent {
  name: string;
  source: string;
  stubCode: string;
  isResolved: boolean;
  usedInComponents: string[];
}

export interface ImportResolution {
  importPath: string;
  specifiers: string[];
  isResolved: boolean;
  isExternal: boolean; // npm package
  isRelative: boolean; // relative import
  resolvedPath?: string;
}

export interface DependencyAnalysis {
  resolved: ImportResolution[];
  unresolved: ImportResolution[];
  stubs: StubComponent[];
  externalPackages: string[];
}

export interface StubGenerationOptions {
  preserveChildren?: boolean;
  preserveProps?: boolean;
  addDebugLogs?: boolean;
  componentPrefix?: string;
}

