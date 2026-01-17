/**
 * Prop Inference System
 * Infer and generate mock props for React components
 */

import type { ComponentAnalysis, PropInfo } from './analyzer-types';
import type {
  InferredProps,
  PropInferenceOptions,
  PropInferenceResult,
  MockPropValue,
} from './prop-inference-types';
import { generateMockValue, resetSeed } from './mock-generators';

/**
 * Parse complex type to extract base type information
 */
function parseTypeString(typeStr: string): {
  baseType: string;
  isArray: boolean;
  isOptional: boolean;
  isUnion: boolean;
  unionTypes: string[];
} {
  const trimmed = typeStr.trim();

  // Check if array
  const isArray = trimmed.endsWith('[]') || 
                  /Array<.*>/.test(trimmed) || 
                  /ReadonlyArray<.*>/.test(trimmed);

  // Check if union
  const isUnion = trimmed.includes('|');
  const unionTypes = isUnion 
    ? trimmed.split('|').map(t => t.trim()).filter(t => t !== 'undefined' && t !== 'null')
    : [];

  // Check if optional (has undefined or null in union)
  const isOptional = trimmed.includes('| undefined') || 
                     trimmed.includes('| null') ||
                     trimmed.includes('undefined |') ||
                     trimmed.includes('null |');

  // Extract base type
  let baseType = trimmed;
  if (isArray) {
    if (trimmed.endsWith('[]')) {
      baseType = trimmed.slice(0, -2);
    } else {
      const match = trimmed.match(/(?:Readonly)?Array<(.+)>/);
      if (match) {
        baseType = match[1];
      }
    }
  } else if (isUnion && unionTypes.length > 0) {
    baseType = unionTypes[0];
  }

  return {
    baseType,
    isArray,
    isOptional,
    isUnion,
    unionTypes,
  };
}

/**
 * Infer confidence level based on type information
 */
function inferConfidence(
  prop: PropInfo,
  typeInfo: ReturnType<typeof parseTypeString>
): 'high' | 'medium' | 'low' {
  // High confidence: explicit type annotation
  if (prop.type && prop.type !== 'any' && prop.type !== 'unknown') {
    return 'high';
  }

  // Medium confidence: has default value
  if (prop.defaultValue) {
    return 'medium';
  }

  // Low confidence: inferred or any type
  return 'low';
}

/**
 * Determine source of mock value
 */
function inferSource(prop: PropInfo): MockPropValue['source'] {
  if (prop.defaultValue) {
    return 'default';
  }
  if (prop.type && prop.type !== 'any') {
    return 'type-annotation';
  }
  return 'inferred';
}

/**
 * Generate mock value for a single prop
 */
function generatePropMock(
  prop: PropInfo,
  options: PropInferenceOptions
): MockPropValue {
  const { useRealisticValues = true } = options;

  // Use default value if available
  if (prop.defaultValue) {
    return {
      value: prop.defaultValue,
      type: prop.type || 'any',
      confidence: 'high',
      source: 'default',
    };
  }

  // Parse type information
  const typeInfo = parseTypeString(prop.type || 'any');

  // Generate mock value
  const mockValue = generateMockValue(
    typeInfo.baseType,
    prop.name,
    useRealisticValues
  );

  // Wrap in array if needed
  const finalValue = typeInfo.isArray && !Array.isArray(mockValue)
    ? [mockValue]
    : mockValue;

  return {
    value: finalValue,
    type: prop.type || 'any',
    confidence: inferConfidence(prop, typeInfo),
    source: inferSource(prop),
  };
}

/**
 * Main prop inference function
 * Infer and generate mock props for a React component
 */
export function inferProps(
  componentAst: ComponentAnalysis,
  options: PropInferenceOptions = {}
): PropInferenceResult {
  const {
    includeOptionalProps = false,
    seed,
  } = options;

  // Reset seed for deterministic generation
  if (seed !== undefined) {
    resetSeed(seed);
  }

  const props: InferredProps = {};
  const missingRequired: string[] = [];
  const warnings: string[] = [];

  // Process each prop
  componentAst.props.forEach((prop) => {
    // Skip optional props if not requested
    if (!prop.required && !includeOptionalProps) {
      return;
    }

    try {
      // Generate mock value
      const mockProp = generatePropMock(prop, options);

      // Add to props
      props[prop.name] = mockProp;

      // Warn if low confidence
      if (mockProp.confidence === 'low' && prop.required) {
        warnings.push(
          `Low confidence mock value for required prop "${prop.name}" of type "${prop.type}"`
        );
      }

      // Track missing required props that couldn't be inferred
      if (prop.required && mockProp.value === null && mockProp.type === 'any') {
        missingRequired.push(prop.name);
      }
    } catch (error) {
      warnings.push(
        `Failed to generate mock for prop "${prop.name}": ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
      if (prop.required) {
        missingRequired.push(prop.name);
      }
    }
  });

  return {
    props,
    missingRequired,
    warnings,
  };
}

/**
 * Generate simple mock props (just values, not metadata)
 */
export function inferSimpleProps(
  componentAst: ComponentAnalysis,
  options: PropInferenceOptions = {}
): Record<string, any> {
  const result = inferProps(componentAst, options);
  
  // Extract just the values
  const simpleProps: Record<string, any> = {};
  Object.entries(result.props).forEach(([key, mockProp]) => {
    simpleProps[key] = mockProp.value;
  });

  return simpleProps;
}

/**
 * Generate props from a list of prop names and types
 */
export function generateMockProps(
  propsSchema: Array<{ name: string; type: string; required?: boolean }>,
  options: PropInferenceOptions = {}
): Record<string, any> {
  const { useRealisticValues = true, seed } = options;

  if (seed !== undefined) {
    resetSeed(seed);
  }

  const mockProps: Record<string, any> = {};

  propsSchema.forEach((prop) => {
    const mockValue = generateMockValue(
      prop.type,
      prop.name,
      useRealisticValues
    );
    mockProps[prop.name] = mockValue;
  });

  return mockProps;
}

/**
 * Validate if generated props match component requirements
 */
export function validateProps(
  componentAst: ComponentAnalysis,
  props: Record<string, any>
): {
  valid: boolean;
  missingRequired: string[];
  extraProps: string[];
  typeErrors: Array<{ prop: string; expected: string; received: string }>;
} {
  const missingRequired: string[] = [];
  const extraProps: string[] = [];
  const typeErrors: Array<{ prop: string; expected: string; received: string }> = [];

  // Check required props
  componentAst.props.forEach((prop) => {
    if (prop.required && !(prop.name in props)) {
      missingRequired.push(prop.name);
    }
  });

  // Check for extra props
  const validPropNames = new Set(componentAst.props.map(p => p.name));
  Object.keys(props).forEach((propName) => {
    if (!validPropNames.has(propName)) {
      extraProps.push(propName);
    }
  });

  // Basic type checking
  componentAst.props.forEach((prop) => {
    if (prop.name in props) {
      const value = props[prop.name];
      const receivedType = typeof value;
      const expectedType = prop.type?.toLowerCase() || 'any';

      // Simple type validation
      if (
        expectedType !== 'any' &&
        !expectedType.includes('|') &&
        receivedType !== expectedType &&
        !(expectedType === 'object' && value === null)
      ) {
        typeErrors.push({
          prop: prop.name,
          expected: prop.type || 'any',
          received: receivedType,
        });
      }
    }
  });

  return {
    valid: missingRequired.length === 0 && typeErrors.length === 0,
    missingRequired,
    extraProps,
    typeErrors,
  };
}

