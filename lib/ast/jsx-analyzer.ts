/**
 * JSX Analyzer
 * Extracts and normalizes JSX tree structure
 */

import traverse from '@babel/traverse';
import * as t from '@babel/types';
import type { JSXTreeNode, JSXAttribute } from './analyzer-types';

/**
 * Convert JSX attribute value to string or tree node
 */
function convertAttributeValue(
  value: t.JSXAttribute['value']
): string | JSXTreeNode | undefined {
  if (!value) {
    return undefined;
  }

  if (t.isStringLiteral(value)) {
    return value.value;
  }

  if (t.isJSXExpressionContainer(value)) {
    const expr = value.expression;
    
    if (t.isStringLiteral(expr)) {
      return expr.value;
    }
    if (t.isNumericLiteral(expr)) {
      return expr.value.toString();
    }
    if (t.isBooleanLiteral(expr)) {
      return expr.value.toString();
    }
    if (t.isIdentifier(expr)) {
      return `{${expr.name}}`;
    }
    if (t.isMemberExpression(expr)) {
      return `{expression}`;
    }
    if (t.isArrowFunctionExpression(expr) || t.isFunctionExpression(expr)) {
      return `{function}`;
    }
    
    return `{expression}`;
  }

  if (t.isJSXElement(value)) {
    return convertJSXElement(value);
  }

  if (t.isJSXFragment(value)) {
    return convertJSXFragment(value);
  }

  return undefined;
}

/**
 * Convert JSX attributes to normalized structure
 */
function convertAttributes(
  attributes: (t.JSXAttribute | t.JSXSpreadAttribute)[]
): JSXAttribute[] {
  return attributes.map((attr) => {
    if (t.isJSXSpreadAttribute(attr)) {
      return {
        name: '...',
        value: '{...props}',
        isSpread: true,
      };
    }

    const name = t.isJSXIdentifier(attr.name)
      ? attr.name.name
      : t.isJSXNamespacedName(attr.name)
      ? `${attr.name.namespace.name}:${attr.name.name.name}`
      : 'unknown';

    return {
      name,
      value: convertAttributeValue(attr.value),
      isSpread: false,
    };
  });
}

/**
 * Get element name from JSX opening element
 */
function getElementName(name: t.JSXOpeningElement['name']): string {
  if (t.isJSXIdentifier(name)) {
    return name.name;
  }
  if (t.isJSXMemberExpression(name)) {
    const parts: string[] = [];
    let current: t.JSXMemberExpression | t.JSXIdentifier = name;
    
    while (t.isJSXMemberExpression(current)) {
      if (t.isJSXIdentifier(current.property)) {
        parts.unshift(current.property.name);
      }
      current = current.object;
    }
    
    if (t.isJSXIdentifier(current)) {
      parts.unshift(current.name);
    }
    
    return parts.join('.');
  }
  if (t.isJSXNamespacedName(name)) {
    return `${name.namespace.name}:${name.name.name}`;
  }
  return 'unknown';
}

/**
 * Convert JSX children to normalized tree nodes
 */
function convertChildren(
  children: (t.JSXElement | t.JSXFragment | t.JSXText | t.JSXExpressionContainer | t.JSXSpreadChild)[]
): JSXTreeNode[] {
  return children
    .map((child) => {
      if (t.isJSXElement(child)) {
        return convertJSXElement(child);
      }
      if (t.isJSXFragment(child)) {
        return convertJSXFragment(child);
      }
      if (t.isJSXText(child)) {
        const text = child.value.trim();
        if (!text) return null;
        return {
          type: 'text' as const,
          value: text,
        };
      }
      if (t.isJSXExpressionContainer(child)) {
        const expr = child.expression;
        if (t.isJSXEmptyExpression(expr)) {
          return null;
        }
        
        let value = '{expression}';
        if (t.isStringLiteral(expr)) {
          value = expr.value;
        } else if (t.isNumericLiteral(expr)) {
          value = expr.value.toString();
        } else if (t.isIdentifier(expr)) {
          value = `{${expr.name}}`;
        }
        
        return {
          type: 'expression' as const,
          value,
        };
      }
      if (t.isJSXSpreadChild(child)) {
        return {
          type: 'expression' as const,
          value: '{...children}',
        };
      }
      return null;
    })
    .filter((node): node is JSXTreeNode => node !== null);
}

/**
 * Convert JSX element to normalized structure
 */
function convertJSXElement(element: t.JSXElement): JSXTreeNode {
  const name = getElementName(element.openingElement.name);
  const attributes = convertAttributes(element.openingElement.attributes);
  const children = convertChildren(element.children);
  const selfClosing = element.openingElement.selfClosing;

  return {
    type: 'element',
    name,
    attributes,
    children,
    selfClosing,
  };
}

/**
 * Convert JSX fragment to normalized structure
 */
function convertJSXFragment(fragment: t.JSXFragment): JSXTreeNode {
  const children = convertChildren(fragment.children);

  return {
    type: 'fragment',
    children,
  };
}

/**
 * Extract JSX tree from component node
 */
export function extractJSXTree(node: t.Node): JSXTreeNode | null {
  let jsxTree: JSXTreeNode | null = null;

  traverse(node as any, {
    noScope: true,
    ReturnStatement(path) {
      if (path.node.argument) {
        if (t.isJSXElement(path.node.argument)) {
          jsxTree = convertJSXElement(path.node.argument);
          path.stop();
        } else if (t.isJSXFragment(path.node.argument)) {
          jsxTree = convertJSXFragment(path.node.argument);
          path.stop();
        } else if (t.isConditionalExpression(path.node.argument)) {
          // Handle ternary returns: return condition ? <A /> : <B />
          // For simplicity, we'll extract both branches
          // In a more complex implementation, you might want to handle this differently
        } else if (t.isLogicalExpression(path.node.argument)) {
          // Handle logical expressions: return show && <Component />
        }
      }
    },
    ArrowFunctionExpression(path) {
      // Check for implicit return
      if (t.isJSXElement(path.node.body)) {
        jsxTree = convertJSXElement(path.node.body);
        path.stop();
      } else if (t.isJSXFragment(path.node.body)) {
        jsxTree = convertJSXFragment(path.node.body);
        path.stop();
      }
    },
  });

  return jsxTree;
}

/**
 * Extract all JSX elements used in the tree (for finding child components)
 */
export function extractJSXComponents(jsxTree: JSXTreeNode | null): string[] {
  if (!jsxTree) {
    return [];
  }

  const components = new Set<string>();

  function walk(node: JSXTreeNode) {
    if (node.type === 'element' && node.name) {
      // Only include PascalCase names (components, not HTML elements)
      if (/^[A-Z]/.test(node.name)) {
        components.add(node.name);
      }
    }

    if (node.children) {
      node.children.forEach(walk);
    }
  }

  walk(jsxTree);

  return Array.from(components);
}

