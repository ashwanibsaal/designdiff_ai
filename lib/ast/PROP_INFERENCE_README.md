# Prop Inference System

Automatically infer and generate mock props for React components based on TypeScript types and usage patterns.

## Features

✅ **Type-Based Inference** - Generate mock values from TypeScript type annotations  
✅ **Semantic Awareness** - Realistic values based on prop names (email, username, etc.)  
✅ **Primitive Support** - string, number, boolean, Date, etc.  
✅ **Complex Types** - Arrays, objects, unions, functions  
✅ **Default Values** - Use component default values when available  
✅ **Optional Props** - Handle optional props intelligently  
✅ **Deterministic** - Seed-based random generation for reproducibility  
✅ **Validation** - Validate generated props against component requirements  

## Quick Start

```typescript
import { analyzeReactComponent, inferProps } from '@/lib/ast';

const sourceCode = `
  interface ButtonProps {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  }

  export function Button({ label, onClick, disabled = false }: ButtonProps) {
    return <button onClick={onClick} disabled={disabled}>{label}</button>;
  }
`;

const analysis = analyzeReactComponent(sourceCode);
const result = inferProps(analysis);

console.log(result.props);
// {
//   label: { value: 'Button', type: 'string', confidence: 'high', source: 'type-annotation' },
//   onClick: { value: [Function], type: 'Function', confidence: 'high', source: 'type-annotation' },
//   disabled: { value: false, type: 'boolean', confidence: 'high', source: 'default' }
// }
```

## API Reference

### `inferProps(componentAst, options?)`

Infer mock props with full metadata.

**Parameters:**
- `componentAst: ComponentAnalysis` - Analyzed component from `analyzeReactComponent()`
- `options?: PropInferenceOptions` - Optional configuration

**Returns:** `PropInferenceResult`

```typescript
interface PropInferenceResult {
  props: InferredProps;           // Generated props with metadata
  missingRequired: string[];      // Props that couldn't be inferred
  warnings: string[];             // Inference warnings
}
```

**Example:**
```typescript
const result = inferProps(analysis, {
  includeOptionalProps: true,
  useRealisticValues: true,
  seed: 12345,
});
```

### `inferSimpleProps(componentAst, options?)`

Generate simple props object without metadata.

**Parameters:**
- `componentAst: ComponentAnalysis` - Analyzed component
- `options?: PropInferenceOptions` - Optional configuration

**Returns:** `Record<string, any>` - Simple props object

**Example:**
```typescript
const props = inferSimpleProps(analysis);
// { label: 'Button', onClick: [Function], disabled: false }
```

### `generateMockProps(propsSchema, options?)`

Generate mock props from a schema definition.

**Parameters:**
- `propsSchema: Array<{ name: string; type: string; required?: boolean }>` - Props schema
- `options?: PropInferenceOptions` - Optional configuration

**Returns:** `Record<string, any>`

**Example:**
```typescript
const props = generateMockProps([
  { name: 'username', type: 'string', required: true },
  { name: 'age', type: 'number', required: true },
  { name: 'isAdmin', type: 'boolean', required: false },
]);
// { username: 'John Doe', age: 42, isAdmin: true }
```

### `validateProps(componentAst, props)`

Validate props against component requirements.

**Parameters:**
- `componentAst: ComponentAnalysis` - Analyzed component
- `props: Record<string, any>` - Props to validate

**Returns:** Validation result

```typescript
{
  valid: boolean;
  missingRequired: string[];
  extraProps: string[];
  typeErrors: Array<{ prop: string; expected: string; received: string }>;
}
```

**Example:**
```typescript
const validation = validateProps(analysis, { label: 'Click me' });
console.log(validation.missingRequired); // ['onClick', 'disabled']
```

## Options

```typescript
interface PropInferenceOptions {
  useRealisticValues?: boolean;      // Use realistic mock data (default: true)
  includeOptionalProps?: boolean;    // Include optional props (default: false)
  customGenerators?: Record<string, () => any>; // Custom generators
  seed?: number;                     // Seed for deterministic values
}
```

## Mock Value Generation

### Primitive Types

```typescript
string  → 'Sample text'
number  → 42
boolean → true
Date    → new Date('2024-01-01')
```

### Semantic Values

The system recognizes common prop names and generates realistic values:

```typescript
// Identity
id       → 'id_1234'
name     → 'John Doe'
email    → 'user@example.com'

// Text
title    → 'Sample Title'
message  → 'Sample message'
label    → 'Label'

// URLs
url      → 'https://example.com'
href     → '/sample-path'
src      → '/images/sample.jpg'

// Numbers
count    → 42
price    → 250
age      → 35

// Boolean states
isActive → true
disabled → false
visible  → true

// CSS
className → 'sample-class'
color     → 'primary'
variant   → 'primary'
```

### Complex Types

```typescript
// Arrays
string[]           → ['Item 1', 'Item 2', 'Item 3']
number[]           → [42, 42, 42]
Array<User>        → [{ ... }, { ... }, { ... }]

// Functions
() => void         → () => console.log('onClick called')
(id: number) => {} → () => console.log('onEdit called')

// Objects
object             → {}
Record<string, any> → {}
{ x: number }      → { x: 42 }

// Unions (takes first type)
'primary' | 'secondary' → 'primary'
string | number         → 'Sample text'

// React types
ReactNode          → 'Sample content'
JSX.Element        → null
```

## Usage Examples

### Example 1: Basic Component

```typescript
const code = `
  interface Props {
    title: string;
    count: number;
  }
  export const Component = ({ title, count }: Props) => (
    <div>{title}: {count}</div>
  );
`;

const analysis = analyzeReactComponent(code);
const props = inferSimpleProps(analysis);
// { title: 'Sample Title', count: 42 }
```

### Example 2: With Optional Props

```typescript
const code = `
  interface Props {
    name: string;
    email?: string;
    age?: number;
  }
  export function User({ name, email, age }: Props) {
    return <div>{name}</div>;
  }
`;

const analysis = analyzeReactComponent(code);

// Without optional props
const required = inferSimpleProps(analysis);
// { name: 'John Doe' }

// With optional props
const all = inferSimpleProps(analysis, { includeOptionalProps: true });
// { name: 'John Doe', email: 'user@example.com', age: 35 }
```

### Example 3: Realistic vs Simple Values

```typescript
const analysis = analyzeReactComponent(code);

// Realistic values (semantic-aware)
const realistic = inferSimpleProps(analysis, { useRealisticValues: true });
// { name: 'John Doe', email: 'user@example.com' }

// Simple values (type-based only)
const simple = inferSimpleProps(analysis, { useRealisticValues: false });
// { name: 'Sample text', email: 'Sample text' }
```

### Example 4: Deterministic Generation

```typescript
const analysis = analyzeReactComponent(code);

const props1 = inferSimpleProps(analysis, { seed: 12345 });
const props2 = inferSimpleProps(analysis, { seed: 12345 });
// props1 === props2 (identical)

const props3 = inferSimpleProps(analysis, { seed: 67890 });
// props3 !== props1 (different)
```

### Example 5: Validation

```typescript
const analysis = analyzeReactComponent(code);

const props = { name: 'John' }; // Missing required props
const validation = validateProps(analysis, props);

if (!validation.valid) {
  console.log('Missing:', validation.missingRequired);
  console.log('Extra:', validation.extraProps);
  console.log('Type errors:', validation.typeErrors);
}
```

### Example 6: Via API

```bash
curl -X POST http://localhost:3000/api/infer-props \
  -H "Content-Type: application/json" \
  -d '{
    "sourceCode": "export const Button = ({ label }: { label: string }) => <button>{label}</button>",
    "simple": true,
    "useRealisticValues": true
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "componentName": "Button",
    "props": {
      "label": "Button"
    }
  }
}
```

## Advanced Usage

### Custom Generators

```typescript
const props = inferProps(analysis, {
  customGenerators: {
    userId: () => `user_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: () => Date.now(),
  },
});
```

### Integration with Component Rendering

```typescript
import { analyzeReactComponent, inferSimpleProps } from '@/lib/ast';

// 1. Analyze component
const analysis = analyzeReactComponent(sourceCode);

// 2. Generate props
const mockProps = inferSimpleProps(analysis);

// 3. Render component with mock props
// const element = React.createElement(Component, mockProps);
```

### Batch Processing

```typescript
const components = [
  analyzeReactComponent(code1),
  analyzeReactComponent(code2),
  analyzeReactComponent(code3),
];

const allProps = components.map(comp => ({
  name: comp.name,
  props: inferSimpleProps(comp),
}));
```

## Type Support

### Supported Types

✅ Primitives: string, number, boolean, Date  
✅ Arrays: T[], Array<T>, ReadonlyArray<T>  
✅ Objects: object, Record<K, V>, { ... }  
✅ Functions: () => void, (x: T) => R  
✅ Unions: A | B | C  
✅ Literals: 'value', 123, true  
✅ React types: ReactNode, JSX.Element, etc.  
✅ Event types: MouseEvent, ChangeEvent, etc.  

### Limitations

- Complex generic types may be simplified
- Recursive types are not fully supported
- Conditional types use first branch
- Mapped types are treated as objects

## Best Practices

1. **Use Type Annotations** - Better inference with explicit types
2. **Provide Default Values** - Used directly when available
3. **Semantic Naming** - Better mock values with descriptive names
4. **Include Optional Props** - Set `includeOptionalProps: true` for complete testing
5. **Use Seeds** - Deterministic generation for reproducible tests
6. **Validate Results** - Check `missingRequired` and `warnings`

## Performance

- **Inference**: ~1-5ms per component
- **Generation**: ~0.1ms per prop
- **Memory**: Minimal overhead

## Error Handling

All functions handle errors gracefully:

```typescript
try {
  const props = inferProps(analysis);
  if (props.warnings.length > 0) {
    console.warn('Inference warnings:', props.warnings);
  }
} catch (error) {
  console.error('Failed to infer props:', error);
}
```

## Integration

### With File Upload API

```typescript
import { processUploadedFiles, analyzeReactFile, inferSimpleProps } from '@/lib/ast';

const result = await processUploadedFiles(files);

for (const file of result.files) {
  const analysis = analyzeReactFile(readFileContent(file.path));
  
  analysis.components.forEach(component => {
    const props = inferSimpleProps(component);
    console.log(`${component.name}:`, props);
  });
}
```

### With Testing

```typescript
import { render } from '@testing-library/react';
import { analyzeReactComponent, inferSimpleProps } from '@/lib/ast';

const analysis = analyzeReactComponent(componentCode);
const mockProps = inferSimpleProps(analysis);

render(<Component {...mockProps} />);
```

## API Endpoint

**POST** `/api/infer-props`

Request:
```json
{
  "sourceCode": "export const Button = ...",
  "includeOptionalProps": true,
  "useRealisticValues": true,
  "simple": false,
  "seed": 12345
}
```

Response:
```json
{
  "success": true,
  "data": {
    "componentName": "Button",
    "props": { ... },
    "missingRequired": [],
    "warnings": []
  }
}
```

## Examples

See `prop-inference-examples.ts` for 8 comprehensive usage examples.

## License

Part of DesignDiff AI project.

