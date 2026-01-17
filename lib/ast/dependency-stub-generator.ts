/**
 * Dependency Stub Generator
 * Generate mock components for unresolved imports
 */

import type {
  StubComponent,
  ImportResolution,
  DependencyAnalysis,
  StubGenerationOptions,
} from './dependency-stub-types';
import type { ComponentAnalysis, ImportInfo } from './analyzer-types';
import path from 'path';

/**
 * Check if import is an external package (npm)
 */
function isExternalPackage(importPath: string): boolean {
  // External packages don't start with . or /
  return !importPath.startsWith('.') && !importPath.startsWith('/');
}

/**
 * Check if import is relative
 */
function isRelativeImport(importPath: string): boolean {
  return importPath.startsWith('.') || importPath.startsWith('/');
}

/**
 * Generate stub code for a component
 */
export function generateStubComponent(
  componentName: string,
  options: StubGenerationOptions = {}
): string {
  const {
    preserveChildren = true,
    preserveProps = true,
    addDebugLogs = false,
    componentPrefix = 'Stub',
  } = options;

  const stubName = `${componentPrefix}${componentName}`;

  let stubCode = `// Auto-generated stub for ${componentName}\n`;
  
  if (addDebugLogs) {
    stubCode += `import React from 'react';\n\n`;
    stubCode += `export const ${stubName} = (props: any) => {\n`;
    stubCode += `  console.log('[Stub] ${componentName} rendered with props:', props);\n`;
    
    if (preserveChildren && preserveProps) {
      stubCode += `  const { children, ...otherProps } = props;\n`;
      stubCode += `  return (\n`;
      stubCode += `    <div data-stub="${componentName}" {...otherProps}>\n`;
      stubCode += `      {children}\n`;
      stubCode += `    </div>\n`;
      stubCode += `  );\n`;
    } else if (preserveChildren) {
      stubCode += `  return (\n`;
      stubCode += `    <div data-stub="${componentName}">\n`;
      stubCode += `      {props.children}\n`;
      stubCode += `    </div>\n`;
      stubCode += `  );\n`;
    } else if (preserveProps) {
      stubCode += `  return <div data-stub="${componentName}" {...props} />;\n`;
    } else {
      stubCode += `  return <div data-stub="${componentName}" />;\n`;
    }
    stubCode += `};\n`;
  } else {
    // Simple stub without debug logs
    if (preserveChildren && preserveProps) {
      stubCode += `export const ${stubName} = ({ children, ...props }: any) => (\n`;
      stubCode += `  <div data-stub="${componentName}" {...props}>{children}</div>\n`;
      stubCode += `);\n`;
    } else if (preserveChildren) {
      stubCode += `export const ${stubName} = ({ children }: any) => (\n`;
      stubCode += `  <div data-stub="${componentName}">{children}</div>\n`;
      stubCode += `);\n`;
    } else if (preserveProps) {
      stubCode += `export const ${stubName} = (props: any) => (\n`;
      stubCode += `  <div data-stub="${componentName}" {...props} />\n`;
      stubCode += `);\n`;
    } else {
      stubCode += `export const ${stubName} = () => (\n`;
      stubCode += `  <div data-stub="${componentName}" />\n`;
      stubCode += `);\n`;
    }
  }

  return stubCode;
}

/**
 * Generate default export stub
 */
export function generateDefaultStub(
  moduleName: string,
  options: StubGenerationOptions = {}
): string {
  const {
    preserveChildren = true,
    preserveProps = true,
    addDebugLogs = false,
  } = options;

  let stubCode = `// Auto-generated default export stub for ${moduleName}\n`;
  
  if (addDebugLogs) {
    stubCode += `import React from 'react';\n\n`;
    stubCode += `const DefaultStub = (props: any) => {\n`;
    stubCode += `  console.log('[Stub] Default export from ${moduleName} rendered with props:', props);\n`;
    
    if (preserveChildren && preserveProps) {
      stubCode += `  const { children, ...otherProps } = props;\n`;
      stubCode += `  return <div data-stub="${moduleName}" {...otherProps}>{children}</div>;\n`;
    } else if (preserveChildren) {
      stubCode += `  return <div data-stub="${moduleName}">{props.children}</div>;\n`;
    } else if (preserveProps) {
      stubCode += `  return <div data-stub="${moduleName}" {...props} />;\n`;
    } else {
      stubCode += `  return <div data-stub="${moduleName}" />;\n`;
    }
    stubCode += `};\n\n`;
    stubCode += `export default DefaultStub;\n`;
  } else {
    if (preserveChildren && preserveProps) {
      stubCode += `const DefaultStub = ({ children, ...props }: any) => (\n`;
      stubCode += `  <div data-stub="${moduleName}" {...props}>{children}</div>\n`;
      stubCode += `);\n\nexport default DefaultStub;\n`;
    } else if (preserveChildren) {
      stubCode += `const DefaultStub = ({ children }: any) => (\n`;
      stubCode += `  <div data-stub="${moduleName}">{children}</div>\n`;
      stubCode += `);\n\nexport default DefaultStub;\n`;
    } else {
      stubCode += `const DefaultStub = (props: any) => <div data-stub="${moduleName}" />;\n`;
      stubCode += `export default DefaultStub;\n`;
    }
  }

  return stubCode;
}

/**
 * Generate module stub with all exports
 */
export function generateModuleStub(
  importInfo: ImportInfo,
  options: StubGenerationOptions = {}
): string {
  let stubCode = `// Auto-generated stub for ${importInfo.source}\n`;
  
  // Generate stubs for each imported specifier
  importInfo.specifiers.forEach((spec) => {
    if (!spec.isTypeOnly) {
      const componentName = spec.imported || spec.local;
      stubCode += '\n' + generateStubComponent(componentName, options);
    }
  });

  // Add default export if needed
  if (importInfo.importType === 'default') {
    stubCode += '\n' + generateDefaultStub(importInfo.source, options);
  }

  return stubCode;
}

/**
 * Analyze dependencies and identify unresolved imports
 */
export function analyzeDependencies(
  components: ComponentAnalysis[],
  availableFiles: string[] = []
): DependencyAnalysis {
  const resolved: ImportResolution[] = [];
  const unresolved: ImportResolution[] = [];
  const externalPackages: string[] = [];
  const stubMap = new Map<string, StubComponent>();

  console.log('\n🔍 [Dependency Analysis] Starting analysis...');
  console.log(`📦 Available files: ${availableFiles.length}`);
  console.log(`🧩 Components to analyze: ${components.length}`);

  components.forEach((component) => {
    console.log(`\n📄 Analyzing component: ${component.name}`);
    
    component.imports.forEach((imp) => {
      const importPath = imp.source;
      const specifiers = imp.specifiers.map((s) => s.local);

      console.log(`  📥 Import: "${importPath}" (${imp.importType})`);
      console.log(`    Specifiers: [${specifiers.join(', ')}]`);

      const isExternal = isExternalPackage(importPath);
      const isRelative = isRelativeImport(importPath);

      if (isExternal) {
        console.log(`    ✅ External package detected`);
        if (!externalPackages.includes(importPath)) {
          externalPackages.push(importPath);
        }
        
        // External packages are considered resolved
        resolved.push({
          importPath,
          specifiers,
          isResolved: true,
          isExternal: true,
          isRelative: false,
        });
      } else if (isRelative) {
        // Check if the file exists in available files
        const possiblePaths = [
          importPath,
          `${importPath}.ts`,
          `${importPath}.tsx`,
          `${importPath}.js`,
          `${importPath}.jsx`,
          `${importPath}/index.ts`,
          `${importPath}/index.tsx`,
        ];

        const isResolved = possiblePaths.some((p) =>
          availableFiles.some((f) => f.includes(p) || p.includes(f))
        );

        console.log(`    ${isResolved ? '✅' : '❌'} ${isResolved ? 'Resolved' : 'Unresolved'} relative import`);

        if (isResolved) {
          resolved.push({
            importPath,
            specifiers,
            isResolved: true,
            isExternal: false,
            isRelative: true,
          });
        } else {
          console.log(`    🔧 Creating stubs for: [${specifiers.join(', ')}]`);
          
          unresolved.push({
            importPath,
            specifiers,
            isResolved: false,
            isExternal: false,
            isRelative: true,
          });

          // Generate stubs for unresolved imports
          specifiers.forEach((specifier) => {
            if (!stubMap.has(specifier)) {
              const stub: StubComponent = {
                name: specifier,
                source: importPath,
                stubCode: generateStubComponent(specifier, {
                  preserveChildren: true,
                  preserveProps: true,
                  addDebugLogs: true,
                }),
                isResolved: false,
                usedInComponents: [component.name],
              };
              stubMap.set(specifier, stub);
            } else {
              const existing = stubMap.get(specifier)!;
              existing.usedInComponents.push(component.name);
            }
          });
        }
      }
    });
  });

  const stubs = Array.from(stubMap.values());

  console.log('\n📊 [Dependency Analysis] Summary:');
  console.log(`  ✅ Resolved: ${resolved.length}`);
  console.log(`  ❌ Unresolved: ${unresolved.length}`);
  console.log(`  📦 External packages: ${externalPackages.length}`);
  console.log(`  🔧 Stubs generated: ${stubs.length}`);
  
  if (stubs.length > 0) {
    console.log('\n🔧 Generated stubs:');
    stubs.forEach((stub) => {
      console.log(`  - ${stub.name} (from "${stub.source}")`);
      console.log(`    Used in: [${stub.usedInComponents.join(', ')}]`);
    });
  }

  return {
    resolved,
    unresolved,
    stubs,
    externalPackages,
  };
}

/**
 * Generate stub registry file
 */
export function generateStubRegistry(stubs: StubComponent[]): string {
  let code = `// Auto-generated stub registry\n`;
  code += `// This file contains mock components for unresolved imports\n\n`;
  code += `import React from 'react';\n\n`;

  stubs.forEach((stub) => {
    code += `${stub.stubCode}\n`;
  });

  // Export all stubs
  code += `\n// Export all stubs\n`;
  code += `export {\n`;
  stubs.forEach((stub, index) => {
    code += `  Stub${stub.name}`;
    if (index < stubs.length - 1) code += ',';
    code += '\n';
  });
  code += `};\n`;

  return code;
}

/**
 * Create error boundary wrapper for safe rendering
 */
export function generateErrorBoundary(): string {
  return `// Error Boundary for safe component rendering
import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ComponentErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[Component Error Boundary] Caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div data-error-boundary="true" style={{ padding: '20px', border: '2px solid red' }}>
            <h3>Component Error</h3>
            <p>{this.state.error?.message}</p>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
`;
}

