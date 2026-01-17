/**
 * Prop Inference Type Definitions
 */

export interface MockPropValue {
  value: any;
  type: string;
  confidence: 'high' | 'medium' | 'low';
  source: 'type-annotation' | 'usage' | 'default' | 'inferred';
}

export interface InferredProps {
  [propName: string]: MockPropValue;
}

export interface PropInferenceOptions {
  useRealisticValues?: boolean; // Use realistic mock data vs simple defaults
  includeOptionalProps?: boolean; // Include optional props in mock data
  customGenerators?: Record<string, () => any>; // Custom generators for specific types
  seed?: number; // Seed for deterministic random values
}

export interface PropInferenceResult {
  props: InferredProps;
  missingRequired: string[]; // Props that are required but couldn't be inferred
  warnings: string[];
}

/**
 * Type inference context
 */
export interface TypeInferenceContext {
  typeName: string;
  isArray: boolean;
  isOptional: boolean;
  isUnion: boolean;
  unionTypes?: string[];
  genericTypes?: string[];
}

