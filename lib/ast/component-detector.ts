/**
 * React Component Detector
 * Identifies React components in the AST
 */

import traverse from '@babel/traverse';
import * as t from '@babel/types';
import type { ComponentDetectionResult } from './analyzer-types';

/**
 * Detect if a node returns JSX
 */
function returnsJSX(node: t.Node): boolean {
  let hasJSX = false;

  traverse(node as any, {
    noScope: true,
    ReturnStatement(path) {
      if (path.node.argument && t.isJSXElement(path.node.argument)) {
        hasJSX = true;
        path.stop();
      }
      if (path.node.argument && t.isJSXFragment(path.node.argument)) {
        hasJSX = true;
        path.stop();
      }
    },
    ArrowFunctionExpression(path) {
      // Check implicit return
      if (t.isJSXElement(path.node.body) || t.isJSXFragment(path.node.body)) {
        hasJSX = true;
        path.stop();
      }
    },
  });

  return hasJSX;
}

/**
 * Check if identifier name looks like a component (PascalCase)
 */
function isPascalCase(name: string): boolean {
  return /^[A-Z][a-zA-Z0-9]*$/.test(name);
}

/**
 * Detect function declaration components
 */
export function detectFunctionComponent(
  path: any
): ComponentDetectionResult | null {
  const node = path.node;

  if (!t.isFunctionDeclaration(node)) {
    return null;
  }

  const name = node.id?.name;
  if (!name || !isPascalCase(name)) {
    return null;
  }

  if (!returnsJSX(node)) {
    return null;
  }

  let exportType: 'default' | 'named' | 'none' = 'none';
  
  if (path.parent && t.isExportDefaultDeclaration(path.parent)) {
    exportType = 'default';
  } else if (path.parent && t.isExportNamedDeclaration(path.parent)) {
    exportType = 'named';
  }

  return {
    isComponent: true,
    name,
    node,
    type: 'function',
    exportType,
  };
}

/**
 * Detect arrow function components
 */
export function detectArrowComponent(
  path: any
): ComponentDetectionResult | null {
  const node = path.node;

  if (!t.isVariableDeclarator(node)) {
    return null;
  }

  const name = t.isIdentifier(node.id) ? node.id.name : null;
  if (!name || !isPascalCase(name)) {
    return null;
  }

  if (!t.isArrowFunctionExpression(node.init) && !t.isFunctionExpression(node.init)) {
    return null;
  }

  if (!returnsJSX(node.init)) {
    return null;
  }

  let exportType: 'default' | 'named' | 'none' = 'none';
  
  // Check parent for export
  let parent = path.parentPath;
  while (parent) {
    if (t.isExportDefaultDeclaration(parent.node)) {
      exportType = 'default';
      break;
    } else if (t.isExportNamedDeclaration(parent.node)) {
      exportType = 'named';
      break;
    }
    parent = parent.parentPath;
  }

  return {
    isComponent: true,
    name,
    node: node.init,
    type: 'arrow',
    exportType,
  };
}

/**
 * Detect class components
 */
export function detectClassComponent(
  path: any
): ComponentDetectionResult | null {
  const node = path.node;

  if (!t.isClassDeclaration(node)) {
    return null;
  }

  const name = node.id?.name;
  if (!name || !isPascalCase(name)) {
    return null;
  }

  // Check if extends React.Component or Component
  const superClass = node.superClass;
  let extendsReactComponent = false;

  if (t.isMemberExpression(superClass)) {
    // React.Component or React.PureComponent
    if (
      t.isIdentifier(superClass.object, { name: 'React' }) &&
      t.isIdentifier(superClass.property) &&
      (superClass.property.name === 'Component' ||
        superClass.property.name === 'PureComponent')
    ) {
      extendsReactComponent = true;
    }
  } else if (t.isIdentifier(superClass)) {
    // Component or PureComponent
    if (
      superClass.name === 'Component' ||
      superClass.name === 'PureComponent'
    ) {
      extendsReactComponent = true;
    }
  }

  if (!extendsReactComponent) {
    return null;
  }

  let exportType: 'default' | 'named' | 'none' = 'none';
  
  if (path.parent && t.isExportDefaultDeclaration(path.parent)) {
    exportType = 'default';
  } else if (path.parent && t.isExportNamedDeclaration(path.parent)) {
    exportType = 'named';
  }

  return {
    isComponent: true,
    name,
    node,
    type: 'class',
    exportType,
  };
}

/**
 * Find all components in an AST
 */
export function findComponents(ast: t.File): ComponentDetectionResult[] {
  const components: ComponentDetectionResult[] = [];

  traverse(ast, {
    FunctionDeclaration(path) {
      const component = detectFunctionComponent(path);
      if (component) {
        components.push(component);
      }
    },
    VariableDeclarator(path) {
      const component = detectArrowComponent(path);
      if (component) {
        components.push(component);
      }
    },
    ClassDeclaration(path) {
      const component = detectClassComponent(path);
      if (component) {
        components.push(component);
      }
    },
  });

  return components;
}

