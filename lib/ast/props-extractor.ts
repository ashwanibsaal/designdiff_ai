/**
 * Props Extractor
 * Extracts prop information from React components
 */

import * as t from '@babel/types';
import type { PropInfo } from './analyzer-types';

/**
 * Extract type annotation as string
 */
function extractTypeAnnotation(typeAnnotation: t.TSType | null | undefined): string {
  if (!typeAnnotation) {
    return 'any';
  }

  // Handle TypeScript types
  if (t.isTSType(typeAnnotation)) {
    if (t.isTSStringKeyword(typeAnnotation)) return 'string';
    if (t.isTSNumberKeyword(typeAnnotation)) return 'number';
    if (t.isTSBooleanKeyword(typeAnnotation)) return 'boolean';
    if (t.isTSAnyKeyword(typeAnnotation)) return 'any';
    if (t.isTSUnknownKeyword(typeAnnotation)) return 'unknown';
    if (t.isTSVoidKeyword(typeAnnotation)) return 'void';
    if (t.isTSNullKeyword(typeAnnotation)) return 'null';
    if (t.isTSUndefinedKeyword(typeAnnotation)) return 'undefined';

    if (t.isTSArrayType(typeAnnotation)) {
      const elementType = extractTypeAnnotation(typeAnnotation.elementType);
      return `${elementType}[]`;
    }

    if (t.isTSTypeReference(typeAnnotation)) {
      if (t.isIdentifier(typeAnnotation.typeName)) {
        return typeAnnotation.typeName.name;
      }
    }

    if (t.isTSUnionType(typeAnnotation)) {
      return typeAnnotation.types
        .map((type) => extractTypeAnnotation(type))
        .join(' | ');
    }

    if (t.isTSIntersectionType(typeAnnotation)) {
      return typeAnnotation.types
        .map((type) => extractTypeAnnotation(type))
        .join(' & ');
    }

    if (t.isTSLiteralType(typeAnnotation)) {
      const literal = typeAnnotation.literal;
      if (t.isStringLiteral(literal)) return `"${literal.value}"`;
      if (t.isNumericLiteral(literal)) return literal.value.toString();
      if (t.isBooleanLiteral(literal)) return literal.value.toString();
    }

    if (t.isTSFunctionType(typeAnnotation)) {
      return 'Function';
    }

    if (t.isTSTypeLiteral(typeAnnotation)) {
      return 'object';
    }
  }

  return 'any';
}

/**
 * Extract props from function/arrow function parameters
 */
export function extractPropsFromParams(params: t.Function['params']): PropInfo[] {
  const props: PropInfo[] = [];

  if (params.length === 0) {
    return props;
  }

  const firstParam = params[0];

  // Handle destructured props: function Component({ prop1, prop2 })
  if (t.isObjectPattern(firstParam)) {
    firstParam.properties.forEach((prop) => {
      if (t.isObjectProperty(prop)) {
        if (t.isIdentifier(prop.key)) {
          const propName = prop.key.name;
          let propType = 'any';
          let defaultValue: string | undefined;
          let required = true;

          // Check for default value
          if (t.isAssignmentPattern(prop.value)) {
            required = false;
            if (t.isIdentifier(prop.value.left)) {
              // Extract type from identifier
              if (prop.value.left.typeAnnotation && t.isTSTypeAnnotation(prop.value.left.typeAnnotation)) {
                propType = extractTypeAnnotation(
                  prop.value.left.typeAnnotation.typeAnnotation
                );
              }
            }
            // Extract default value
            if (t.isLiteral(prop.value.right)) {
              defaultValue = String((prop.value.right as any).value);
            }
          } else if (t.isIdentifier(prop.value)) {
            // Extract type from identifier
            if (prop.value.typeAnnotation && t.isTSTypeAnnotation(prop.value.typeAnnotation)) {
              propType = extractTypeAnnotation(
                prop.value.typeAnnotation.typeAnnotation
              );
            }
          }

          props.push({
            name: propName,
            type: propType,
            required,
            defaultValue,
            destructured: true,
          });
        }
      } else if (t.isRestElement(prop)) {
        // Handle rest props: ...rest
        if (t.isIdentifier(prop.argument)) {
          props.push({
            name: `...${prop.argument.name}`,
            type: 'any',
            required: false,
            destructured: true,
          });
        }
      }
    });

    // Extract type from TypeScript type annotation on the parameter
    if (firstParam.typeAnnotation && t.isTSTypeAnnotation(firstParam.typeAnnotation)) {
      const typeAnnotation = firstParam.typeAnnotation.typeAnnotation;
      if (t.isTSTypeReference(typeAnnotation) && t.isIdentifier(typeAnnotation.typeName)) {
        // Reference to a Props interface
        props.forEach((prop) => {
          if (prop.type === 'any') {
            prop.type = `${(typeAnnotation.typeName as t.Identifier).name}.${prop.name}`;
          }
        });
      } else if (t.isTSTypeLiteral(typeAnnotation)) {
        // Inline type: { prop1: string; prop2: number }
        typeAnnotation.members.forEach((member) => {
          if (t.isTSPropertySignature(member) && t.isIdentifier(member.key)) {
            const propName = member.key.name;
            const existingProp = props.find((p) => p.name === propName);
            if (existingProp && member.typeAnnotation && t.isTSTypeAnnotation(member.typeAnnotation)) {
              existingProp.type = extractTypeAnnotation(
                member.typeAnnotation.typeAnnotation
              );
              existingProp.required = !member.optional;
            }
          }
        });
      }
    }
  }
  // Handle non-destructured props: function Component(props)
  else if (t.isIdentifier(firstParam)) {
    const propsName = firstParam.name;
    let propsType = 'any';

    if (firstParam.typeAnnotation && t.isTSTypeAnnotation(firstParam.typeAnnotation)) {
      propsType = extractTypeAnnotation(
        firstParam.typeAnnotation.typeAnnotation
      );
    }

    props.push({
      name: propsName,
      type: propsType,
      required: true,
      destructured: false,
    });
  }

  return props;
}

/**
 * Extract props from class component
 */
export function extractPropsFromClass(node: t.ClassDeclaration): PropInfo[] {
  const props: PropInfo[] = [];

  // Look for Props type parameter in superClass
  if (node.superClass && t.isMemberExpression(node.superClass)) {
    // Check for type parameters
    if (node.superTypeParameters) {
      const typeParams = node.superTypeParameters.params;
      if (typeParams.length > 0 && t.isTSType(typeParams[0])) {
        const propsType = extractTypeAnnotation(typeParams[0]);
        props.push({
          name: 'props',
          type: propsType,
          required: true,
          destructured: false,
        });
      }
    }
  }

  return props;
}

/**
 * Main function to extract props from any component node
 */
export function extractProps(
  node: t.Node,
  componentType: 'function' | 'arrow' | 'class' | 'unknown'
): PropInfo[] {
  if (componentType === 'class' && t.isClassDeclaration(node)) {
    return extractPropsFromClass(node);
  }

  if (
    (componentType === 'function' && t.isFunctionDeclaration(node)) ||
    (componentType === 'arrow' &&
      (t.isArrowFunctionExpression(node) || t.isFunctionExpression(node)))
  ) {
    return extractPropsFromParams(node.params);
  }

  return [];
}

