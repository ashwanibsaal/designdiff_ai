/**
 * Mock Value Generators
 * Generate realistic mock values for different TypeScript types
 */

/**
 * Simple deterministic random number generator
 */
class SeededRandom {
  private seed: number;

  constructor(seed: number = 12345) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  choice<T>(array: T[]): T {
    return array[this.nextInt(0, array.length - 1)];
  }
}

const random = new SeededRandom();

/**
 * Primitive type generators
 */
export const primitiveGenerators: Record<string, () => any> = {
  // String types
  string: () => 'Sample text',
  String: () => 'Sample text',

  // Number types
  number: () => 42,
  Number: () => 42,

  // Boolean types
  boolean: () => true,
  Boolean: () => true,

  // Special types
  any: () => null,
  unknown: () => null,
  void: () => undefined,
  undefined: () => undefined,
  null: () => null,

  // Date
  Date: () => new Date('2024-01-01T00:00:00.000Z'),
};

/**
 * Realistic value generators for common prop names
 */
export const semanticGenerators: Record<string, () => any> = {
  // Identity
  id: () => 'id_' + random.nextInt(1000, 9999),
  key: () => 'key_' + random.nextInt(1000, 9999),
  
  // Text content
  title: () => random.choice(['Sample Title', 'Hello World', 'Welcome', 'Getting Started']),
  name: () => random.choice(['John Doe', 'Jane Smith', 'Alice Johnson', 'Bob Wilson']),
  label: () => random.choice(['Label', 'Button', 'Input', 'Submit']),
  text: () => 'Sample text content',
  description: () => 'This is a sample description for the component',
  content: () => 'Sample content',
  message: () => 'Sample message',
  placeholder: () => 'Enter text here...',

  // URLs and paths
  url: () => 'https://example.com',
  href: () => '/sample-path',
  src: () => '/images/sample.jpg',
  link: () => '/page',
  path: () => '/home',
  
  // Email and contact
  email: () => 'user@example.com',
  phone: () => '+1 (555) 123-4567',

  // Numbers
  count: () => random.nextInt(1, 100),
  total: () => random.nextInt(1, 1000),
  price: () => random.nextInt(10, 1000),
  amount: () => random.nextInt(1, 100),
  quantity: () => random.nextInt(1, 50),
  age: () => random.nextInt(18, 65),
  index: () => 0,
  page: () => 1,
  size: () => random.choice([10, 20, 50, 100]),

  // Boolean states
  isActive: () => true,
  isDisabled: () => false,
  isLoading: () => false,
  isOpen: () => false,
  isVisible: () => true,
  isSelected: () => false,
  isChecked: () => false,
  enabled: () => true,
  disabled: () => false,
  visible: () => true,
  open: () => false,
  active: () => true,

  // CSS and styling
  className: () => 'sample-class',
  classNames: () => ['class-1', 'class-2'],
  style: () => ({ color: 'blue', fontSize: '14px' }),
  color: () => random.choice(['primary', 'secondary', 'success', 'danger', 'warning']),
  variant: () => random.choice(['primary', 'secondary', 'outline', 'ghost']),

  // Date and time
  date: () => new Date('2024-01-01'),
  timestamp: () => Date.now(),
  createdAt: () => new Date('2024-01-01'),
  updatedAt: () => new Date('2024-01-02'),

  // Arrays
  items: () => ['Item 1', 'Item 2', 'Item 3'],
  options: () => [
    { label: 'Option 1', value: '1' },
    { label: 'Option 2', value: '2' },
  ],
  data: () => [{ id: 1, name: 'Sample' }],
  children: () => null, // React children
};

/**
 * Generate mock value for function types
 */
export function generateFunctionMock(propName: string): () => void {
  // Common event handler patterns
  if (propName.startsWith('on')) {
    return () => console.log(`${propName} called`);
  }
  if (propName.startsWith('handle')) {
    return () => console.log(`${propName} called`);
  }
  return () => {};
}

/**
 * Generate mock value for array types
 */
export function generateArrayMock(elementType: string, propName: string): any[] {
  // Check semantic generators first
  if (semanticGenerators[propName]) {
    const result = semanticGenerators[propName]();
    if (Array.isArray(result)) {
      return result;
    }
  }

  // Generate array based on element type
  const mockElement = generateMockValue(elementType, 'item', false);
  return [mockElement, mockElement, mockElement];
}

/**
 * Generate mock value for object types
 */
export function generateObjectMock(typeName: string): any {
  // Common object types
  const objectGenerators: Record<string, () => any> = {
    object: () => ({}),
    Object: () => ({}),
    Record: () => ({}),
    Map: () => new Map(),
    Set: () => new Set(),
    
    // React types
    ReactNode: () => 'Sample content',
    ReactElement: () => null,
    'JSX.Element': () => null,
    
    // Event types
    MouseEvent: () => ({} as any),
    ChangeEvent: () => ({} as any),
    FormEvent: () => ({} as any),
    KeyboardEvent: () => ({} as any),
    
    // Style types
    CSSProperties: () => ({ color: 'blue' }),
    'React.CSSProperties': () => ({ color: 'blue' }),
  };

  if (objectGenerators[typeName]) {
    return objectGenerators[typeName]();
  }

  return {};
}

/**
 * Main mock value generator
 */
export function generateMockValue(
  type: string,
  propName: string,
  useRealistic: boolean = true
): any {
  // Normalize type
  const normalizedType = type.trim();

  // Handle undefined/null
  if (normalizedType === 'undefined') return undefined;
  if (normalizedType === 'null') return null;

  // Try semantic generators first if realistic mode
  if (useRealistic && semanticGenerators[propName]) {
    return semanticGenerators[propName]();
  }

  // Handle primitive types
  if (primitiveGenerators[normalizedType]) {
    return primitiveGenerators[normalizedType]();
  }

  // Handle array types
  if (normalizedType.endsWith('[]')) {
    const elementType = normalizedType.slice(0, -2);
    return generateArrayMock(elementType, propName);
  }
  if (normalizedType.startsWith('Array<') || normalizedType.startsWith('ReadonlyArray<')) {
    const match = normalizedType.match(/<(.+)>/);
    if (match) {
      const elementType = match[1];
      return generateArrayMock(elementType, propName);
    }
    return [];
  }

  // Handle function types
  if (
    normalizedType === 'Function' ||
    normalizedType.includes('=>') ||
    normalizedType.startsWith('(') ||
    propName.startsWith('on') ||
    propName.startsWith('handle')
  ) {
    return generateFunctionMock(propName);
  }

  // Handle union types (take first type)
  if (normalizedType.includes('|')) {
    const types = normalizedType.split('|').map((t) => t.trim());
    // Filter out null and undefined, take first valid type
    const validType = types.find(t => t !== 'null' && t !== 'undefined');
    if (validType) {
      return generateMockValue(validType, propName, useRealistic);
    }
    return null;
  }

  // Handle literal types
  if (normalizedType.startsWith('"') || normalizedType.startsWith("'")) {
    return normalizedType.slice(1, -1);
  }

  // Handle number literals
  if (/^\d+$/.test(normalizedType)) {
    return parseInt(normalizedType, 10);
  }

  // Handle boolean literals
  if (normalizedType === 'true') return true;
  if (normalizedType === 'false') return false;

  // Handle Promise types
  if (normalizedType.startsWith('Promise<')) {
    return Promise.resolve(null);
  }

  // Handle object types
  if (
    normalizedType === 'object' ||
    normalizedType === 'Object' ||
    normalizedType.includes('{') ||
    normalizedType.startsWith('Record<') ||
    normalizedType.startsWith('Map<') ||
    normalizedType.includes('Event') ||
    normalizedType.includes('Element') ||
    normalizedType.includes('Node') ||
    normalizedType.includes('Props')
  ) {
    return generateObjectMock(normalizedType);
  }

  // Default: return null for unknown types
  return null;
}

/**
 * Reset random seed for deterministic generation
 */
export function resetSeed(seed?: number): void {
  if (seed !== undefined) {
    (random as any).seed = seed;
  }
}

