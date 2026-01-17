# React Component AST Analyzer

Comprehensive AST analysis for React components using Babel parser.

## Features

✅ **Component Detection**
- Function declarations: `function Component() {}`
- Arrow functions: `const Component = () => {}`
- Class components: `class Component extends React.Component {}`

✅ **Props Extraction**
- Destructured props with types
- Default values
- Required/optional detection
- TypeScript type annotations

✅ **JSX Tree Analysis**
- Complete JSX structure
- Element attributes
- Child components
- Text and expressions

✅ **Import Analysis**
- Import statements
- Component dependencies
- Type-only imports
- Source tracking

✅ **Hooks Detection**
- All React hooks (useState, useEffect, etc.)
- Custom hooks
- Hook arguments
- Usage statistics

## Installation

Dependencies are already installed:
- `@babel/parser` - Parse JavaScript/TypeScript
- `@babel/traverse` - Traverse AST
- `@babel/types` - AST node types

## Usage

### Basic Analysis

```typescript
import { analyzeReactComponent } from '@/lib/ast';

const sourceCode = `
  import React, { useState } from 'react';

  interface Props {
    title: string;
    count: number;
  }

  export function MyComponent({ title, count }: Props) {
    const [value, setValue] = useState(0);

    return (
      <div>
        <h1>{title}</h1>
        <p>Count: {count}</p>
      </div>
    );
  }
`;

const analysis = analyzeReactComponent(sourceCode);

console.log(analysis);
```

### Result Structure

```typescript
{
  name: "MyComponent",
  componentType: "function",
  exportType: "named",
  props: [
    { name: "title", type: "string", required: true, destructured: true },
    { name: "count", type: "number", required: true, destructured: true }
  ],
  hooks: [
    { name: "useState", arguments: ["0"], line: 10 }
  ],
  imports: [
    {
      source: "react",
      specifiers: [
        { local: "React" },
        { local: "useState", imported: "useState" }
      ],
      importType: "default"
    }
  ],
  jsxTree: {
    type: "element",
    name: "div",
    attributes: [],
    children: [
      {
        type: "element",
        name: "h1",
        children: [{ type: "expression", value: "{title}" }]
      },
      {
        type: "element",
        name: "p",
        children: [
          { type: "text", value: "Count: " },
          { type: "expression", value: "{count}" }
        ]
      }
    ]
  }
}
```

## API Reference

### `analyzeReactComponent(sourceCode, options?)`

Analyze a single React component from source code.

**Parameters:**
- `sourceCode: string` - Source code to analyze
- `options?: AnalysisOptions` - Optional analysis options

**Returns:** `ComponentAnalysis | null`

**Example:**
```typescript
const analysis = analyzeReactComponent(code, {
  includeSourceCode: true,
  extractHooks: true,
});
```

### `analyzeReactFile(sourceCode, filePath?, options?)`

Analyze all components in a file.

**Parameters:**
- `sourceCode: string` - Source code to analyze
- `filePath?: string` - File path for reference
- `options?: AnalysisOptions` - Optional analysis options

**Returns:** `FileAnalysis`

**Example:**
```typescript
const fileAnalysis = analyzeReactFile(code, 'Button.tsx');

fileAnalysis.components.forEach(component => {
  console.log(`Found component: ${component.name}`);
});
```

### `containsReactComponents(sourceCode)`

Quick check if source code contains React components.

**Parameters:**
- `sourceCode: string` - Source code to check

**Returns:** `boolean`

**Example:**
```typescript
if (containsReactComponents(code)) {
  console.log('This file has React components!');
}
```

### `getComponentNames(sourceCode)`

Extract component names from source code.

**Parameters:**
- `sourceCode: string` - Source code to analyze

**Returns:** `string[]`

**Example:**
```typescript
const names = getComponentNames(code);
// ['Button', 'Icon', 'Container']
```

## Types

### ComponentAnalysis

```typescript
interface ComponentAnalysis {
  name: string;
  props: PropInfo[];
  jsxTree: JSXTreeNode | null;
  imports: ImportInfo[];
  exportType: 'default' | 'named' | 'none';
  componentType: 'function' | 'arrow' | 'class' | 'unknown';
  hooks: HookInfo[];
  sourceCode?: string;
}
```

### PropInfo

```typescript
interface PropInfo {
  name: string;
  type?: string;
  required: boolean;
  defaultValue?: string;
  destructured: boolean;
}
```

### JSXTreeNode

```typescript
interface JSXTreeNode {
  type: 'element' | 'fragment' | 'text' | 'expression';
  name?: string;
  attributes?: JSXAttribute[];
  children?: JSXTreeNode[];
  value?: string;
  selfClosing?: boolean;
}
```

### ImportInfo

```typescript
interface ImportInfo {
  source: string;
  specifiers: ImportSpecifier[];
  importType: 'default' | 'named' | 'namespace' | 'side-effect';
}
```

### HookInfo

```typescript
interface HookInfo {
  name: string;
  arguments: string[];
  line?: number;
}
```

## Examples

See `analyzer-example.ts` for comprehensive usage examples:

1. **Function Component Analysis**
2. **Arrow Component Analysis**
3. **Multiple Components in File**
4. **Quick Component Check**
5. **Extract Component Names**
6. **TypeScript Component with Complex Props**
7. **Batch Analysis of Multiple Files**

## Advanced Usage

### Analyzing Uploaded Files

```typescript
import { processUploadedFiles, analyzeReactFile, readFileContent } from '@/lib/ast';

// 1. Upload and extract files
const result = await processUploadedFiles(files);

// 2. Filter for React files
const reactFiles = result.files.filter(
  f => ['.tsx', '.jsx'].includes(f.extension)
);

// 3. Analyze each file
for (const file of reactFiles) {
  const content = readFileContent(file.path);
  const analysis = analyzeReactFile(content, file.relativePath);
  
  console.log(`${file.relativePath}:`);
  console.log(`  - ${analysis.components.length} components`);
  
  analysis.components.forEach(component => {
    console.log(`    - ${component.name} (${component.componentType})`);
    console.log(`      Props: ${component.props.map(p => p.name).join(', ')}`);
    console.log(`      Hooks: ${component.hooks.map(h => h.name).join(', ')}`);
  });
}
```

### Via API Endpoint

```bash
# 1. Upload files
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@project.zip"

# Response: { extractionPath: "/tmp/designdiff-abc123", ... }

# 2. Analyze specific file
curl -X POST http://localhost:3000/api/analyze-component \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "/tmp/designdiff-abc123",
    "filePath": "src/components/Button.tsx"
  }'
```

### React Example

```tsx
'use client';

import { useState } from 'react';
import { analyzeReactComponent } from '@/lib/ast';

export default function CodeAnalyzer() {
  const [code, setCode] = useState('');
  const [analysis, setAnalysis] = useState(null);

  const handleAnalyze = () => {
    try {
      const result = analyzeReactComponent(code);
      setAnalysis(result);
    } catch (error) {
      console.error('Analysis failed:', error);
    }
  };

  return (
    <div>
      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Paste React component code here..."
      />
      <button onClick={handleAnalyze}>Analyze</button>
      
      {analysis && (
        <div>
          <h2>{analysis.name}</h2>
          <p>Type: {analysis.componentType}</p>
          <p>Props: {analysis.props.length}</p>
          <p>Hooks: {analysis.hooks.length}</p>
        </div>
      )}
    </div>
  );
}
```

## Supported Features

### Component Types
- ✅ Function declarations
- ✅ Arrow functions
- ✅ Class components
- ✅ Default exports
- ✅ Named exports
- ✅ React.FC type annotations

### Props
- ✅ Destructured parameters
- ✅ TypeScript interfaces
- ✅ Type annotations
- ✅ Default values
- ✅ Optional props
- ✅ Rest props

### JSX
- ✅ Elements
- ✅ Fragments
- ✅ Attributes
- ✅ Children
- ✅ Expressions
- ✅ Self-closing tags
- ✅ Nested structures

### Hooks
- ✅ All built-in React hooks
- ✅ Custom hooks
- ✅ Hook arguments
- ✅ Line numbers

### Imports
- ✅ Default imports
- ✅ Named imports
- ✅ Namespace imports
- ✅ Side-effect imports
- ✅ Type-only imports

## Limitations

1. **Complex Expressions**: Very complex conditional rendering may be simplified
2. **Dynamic Props**: Props spread with variables are shown as `{...props}`
3. **HOCs**: Higher-order components are not unwrapped
4. **Render Props**: Render prop patterns are treated as expressions
5. **Source Reconstruction**: Original formatting is not preserved

## Performance

- **Parsing**: ~10ms for typical component files
- **Analysis**: ~5ms per component
- **Memory**: ~1-2MB per analyzed file

## Error Handling

All functions throw descriptive errors:

```typescript
try {
  const analysis = analyzeReactComponent(code);
} catch (error) {
  console.error('Failed to analyze:', error.message);
}
```

Errors include:
- Parse errors with line/column info
- Invalid component structure
- Missing required data
- File read errors

## Debugging

Enable detailed logging:

```typescript
const analysis = analyzeReactFile(code, 'Button.tsx', {
  includeSourceCode: true,
  extractHooks: true,
});

console.log('Full analysis:', JSON.stringify(analysis, null, 2));
```

## Integration

### With File Upload API

```typescript
import { processUploadedFiles, analyzeReactFile } from '@/lib/ast';

const result = await processUploadedFiles(files);
const analyses = [];

for (const file of result.files) {
  if (file.extension === '.tsx' || file.extension === '.jsx') {
    const content = readFileContent(file.path);
    const analysis = analyzeReactFile(content, file.relativePath);
    analyses.push(analysis);
  }
}
```

### With Figma Integration

```typescript
// 1. Analyze React component
const componentAnalysis = analyzeReactComponent(code);

// 2. Extract component structure
const structure = {
  name: componentAnalysis.name,
  props: componentAnalysis.props,
  children: extractChildComponents(componentAnalysis.jsxTree),
};

// 3. Compare with Figma design
const comparison = compareFigmaDesign(structure, figmaData);
```

## Testing

Run the examples:

```bash
npm run analyze-examples
```

Or use programmatically:

```typescript
import { exampleAnalyzeFunctionComponent } from '@/lib/ast/analyzer-example';

await exampleAnalyzeFunctionComponent();
```

## Contributing

The analyzer is modular:

- `parser.ts` - Babel parsing
- `component-detector.ts` - Component detection
- `props-extractor.ts` - Props extraction
- `jsx-analyzer.ts` - JSX tree extraction
- `import-analyzer.ts` - Import analysis
- `hooks-extractor.ts` - Hooks detection
- `component-analyzer.ts` - Main analyzer

Each module can be enhanced independently.

## License

Part of DesignDiff AI project.

