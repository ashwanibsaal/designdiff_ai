/**
 * Import Analyzer
 * Extracts import statements and tracks component dependencies
 */

import traverse from '@babel/traverse';
import * as t from '@babel/types';
import type { ImportInfo, ImportSpecifier } from './analyzer-types';

/**
 * Extract import information from AST
 */
export function extractImports(ast: t.File): ImportInfo[] {
  const imports: ImportInfo[] = [];

  traverse(ast, {
    ImportDeclaration(path) {
      const node = path.node;
      const source = node.source.value;
      const specifiers: ImportSpecifier[] = [];
      let importType: ImportInfo['importType'] = 'named';

      node.specifiers.forEach((spec) => {
        if (t.isImportDefaultSpecifier(spec)) {
          importType = 'default';
          specifiers.push({
            local: spec.local.name,
            isTypeOnly: node.importKind === 'type',
          });
        } else if (t.isImportSpecifier(spec)) {
          const imported = t.isIdentifier(spec.imported)
            ? spec.imported.name
            : spec.imported.value;
          specifiers.push({
            local: spec.local.name,
            imported,
            isTypeOnly: node.importKind === 'type' || spec.importKind === 'type',
          });
        } else if (t.isImportNamespaceSpecifier(spec)) {
          importType = 'namespace';
          specifiers.push({
            local: spec.local.name,
            isTypeOnly: node.importKind === 'type',
          });
        }
      });

      // Side-effect import: import './styles.css'
      if (specifiers.length === 0) {
        importType = 'side-effect';
      }

      imports.push({
        source,
        specifiers,
        importType,
      });
    },
  });

  return imports;
}

/**
 * Filter React-related imports
 */
export function getReactImports(imports: ImportInfo[]): ImportInfo[] {
  return imports.filter(
    (imp) => imp.source === 'react' || imp.source.startsWith('react/')
  );
}

/**
 * Filter component imports (likely components based on naming)
 */
export function getComponentImports(imports: ImportInfo[]): ImportInfo[] {
  return imports.filter((imp) => {
    // Check if any imported name is PascalCase (component convention)
    return imp.specifiers.some((spec) => /^[A-Z]/.test(spec.local));
  });
}

/**
 * Get all imported component names
 */
export function getImportedComponentNames(imports: ImportInfo[]): string[] {
  const names = new Set<string>();

  imports.forEach((imp) => {
    imp.specifiers.forEach((spec) => {
      // Only include PascalCase names (components)
      if (/^[A-Z]/.test(spec.local) && !spec.isTypeOnly) {
        names.add(spec.local);
      }
    });
  });

  return Array.from(names);
}

/**
 * Check if a specific module is imported
 */
export function isModuleImported(imports: ImportInfo[], moduleName: string): boolean {
  return imports.some((imp) => imp.source === moduleName);
}

/**
 * Get import statement for a specific identifier
 */
export function getImportForIdentifier(
  imports: ImportInfo[],
  identifier: string
): ImportInfo | null {
  for (const imp of imports) {
    const spec = imp.specifiers.find((s) => s.local === identifier);
    if (spec) {
      return imp;
    }
  }
  return null;
}

