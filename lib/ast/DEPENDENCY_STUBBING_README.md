# Dependency Stubbing System

Automatically detect and stub unresolved imports to prevent runtime crashes.

## Features

✅ **Unresolved Import Detection** - Identify imports that can't be resolved  
✅ **Automatic Stub Generation** - Generate mock components for missing imports  
✅ **Props Preservation** - Stubs preserve passed props  
✅ **Children Support** - Stubs render children properly  
✅ **Debug Logging** - Optional console logs for stub rendering  
✅ **Error Boundary** - Safe rendering wrapper to catch errors  
✅ **External Package Detection** - Identify npm packages vs local imports  

## Quick Start

```typescript
import { analyzeDependencies, generateStubRegistry } from '@/lib/ast';

// Analyze components
const components = [componentAnalysis1, componentAnalysis2];
const availableFiles = ['src/App.tsx', 'src/Button.tsx'];

const analysis = analyzeDependencies(components, availableFiles);

console.log(`Resolved: ${analysis.resolved.length}`);
console.log(`Unresolved: ${analysis.unresolved.length}`);
console.log(`Stubs needed: ${analysis.stubs.length}`);

// Generate stub registry
const stubCode = generateStubRegistry(analysis.stubs);
```

## Stub Component Example

Generated stub components look like:

```typescript
// Auto-generated stub for Button
import React from 'react';

export const StubButton = (props: any) => {
  console.log('[Stub] Button rendered with props:', props);
  const { children, ...otherProps } = props;
  return (
    <div data-stub="Button" {...otherProps}>
      {children}
    </div>
  );
};
```

## API Reference

### `analyzeDependencies(components, availableFiles)`

Analyze component dependencies and identify unresolved imports.

**Parameters:**
- `components: ComponentAnalysis[]` - Array of analyzed components
- `availableFiles: string[]` - List of available file paths

**Returns:** `DependencyAnalysis`

```typescript
interface DependencyAnalysis {
  resolved: ImportResolution[];      // Successfully resolved imports
  unresolved: ImportResolution[];    // Failed to resolve imports
  stubs: StubComponent[];            // Generated stub components
  externalPackages: string[];        // External npm packages
}
```

### `generateStubComponent(componentName, options?)`

Generate a single stub component.

**Parameters:**
- `componentName: string` - Name of the component
- `options?: StubGenerationOptions`

**Returns:** `string` - Generated component code

**Options:**
```typescript
interface StubGenerationOptions {
  preserveChildren?: boolean;   // Render children (default: true)
  preserveProps?: boolean;      // Spread props (default: true)
  addDebugLogs?: boolean;       // Add console logs (default: false)
  componentPrefix?: string;     // Prefix for stub name (default: 'Stub')
}
```

### `generateStubRegistry(stubs)`

Generate a registry file with all stubs.

**Parameters:**
- `stubs: StubComponent[]` - Array of stub components

**Returns:** `string` - Complete module code

### `generateErrorBoundary()`

Generate an error boundary component for safe rendering.

**Returns:** `string` - Error boundary component code

## Usage Examples

### Example 1: Basic Dependency Analysis

```typescript
const code1 = `
  import { Button } from './Button';  // Will be checked
  import React from 'react';          // External package
  
  export const App = () => <Button>Click</Button>;
`;

const analysis = analyzeReactComponent(code1);
const deps = analyzeDependencies([analysis], ['src/App.tsx']);

// If Button.tsx doesn't exist:
// deps.unresolved will contain './Button'
// deps.stubs will contain StubButton
```

### Example 2: Generate Stubs

```typescript
const stub = generateStubComponent('Button', {
  preserveChildren: true,
  preserveProps: true,
  addDebugLogs: true,
});

console.log(stub);
// Outputs full stub component code
```

### Example 3: Custom Stub Options

```typescript
// Simple stub without debug logs
const simple = generateStubComponent('Card', {
  preserveChildren: true,
  preserveProps: false,
  addDebugLogs: false,
});

// Debug stub with logging
const debug = generateStubComponent('Modal', {
  preserveChildren: true,
  preserveProps: true,
  addDebugLogs: true,
  componentPrefix: 'Mock',
});
```

### Example 4: Full Workflow

```typescript
import {
  analyzeReactFile,
  analyzeDependencies,
  generateStubRegistry,
  generateErrorBoundary,
} from '@/lib/ast';

// 1. Analyze uploaded files
const files = ['src/App.tsx', 'src/Home.tsx'];
const components = [];

for (const file of files) {
  const code = readFileContent(file);
  const analysis = analyzeReactFile(code, file);
  components.push(...analysis.components);
}

// 2. Analyze dependencies
const deps = analyzeDependencies(components, files);

// 3. Generate stubs for unresolved imports
if (deps.stubs.length > 0) {
  const stubRegistry = generateStubRegistry(deps.stubs);
  const errorBoundary = generateErrorBoundary();
  
  // Save to files
  fs.writeFileSync('generated/stubs.tsx', stubRegistry);
  fs.writeFileSync('generated/ErrorBoundary.tsx', errorBoundary);
}

// 4. Log results
console.log('Dependency Analysis:');
console.log(`- Resolved: ${deps.resolved.length}`);
console.log(`- Unresolved: ${deps.unresolved.length}`);
console.log(`- External packages: ${deps.externalPackages.join(', ')}`);
console.log(`- Stubs generated: ${deps.stubs.length}`);
```

### Example 5: Via API

```bash
# Upload files
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@project.zip"

# Response: { extractionPath: "/tmp/designdiff-abc123", ... }

# Analyze dependencies
curl -X POST http://localhost:3000/api/analyze-dependencies \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "/tmp/designdiff-abc123",
    "generateStubs": true
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalComponents": 5,
      "resolvedImports": 8,
      "unresolvedImports": 3,
      "stubsGenerated": 3
    },
    "unresolved": [
      {
        "importPath": "./components/MissingButton",
        "specifiers": ["Button"],
        "isResolved": false
      }
    ],
    "stubs": [
      {
        "name": "Button",
        "source": "./components/MissingButton",
        "usedInComponents": ["App", "Home"]
      }
    ],
    "stubRegistryCode": "// Generated stub code...",
    "errorBoundaryCode": "// Error boundary code..."
  }
}
```

## Import Resolution Logic

### External Packages (Always Resolved)
```typescript
import React from 'react';           // ✅ External package
import { useState } from 'react';    // ✅ External package  
import axios from 'axios';           // ✅ External package
```

### Relative Imports (Checked Against Available Files)
```typescript
import { Button } from './Button';   // ✅ If Button.tsx exists
import { utils } from '../utils';    // ❌ If utils.ts doesn't exist
import './styles.css';               // ✅ If styles.css exists
```

### Resolution Algorithm

1. Check if import is external (no `.` or `/` prefix)
2. If external → mark as resolved
3. If relative → check against available files:
   - Try exact path
   - Try with `.ts`, `.tsx`, `.js`, `.jsx` extensions
   - Try with `/index.ts`, `/index.tsx`
4. If found → mark as resolved
5. If not found → generate stub

## Stub Registry Structure

Generated registry exports all stubs:

```typescript
// Auto-generated stub registry
import React from 'react';

export const StubButton = ({ children, ...props }: any) => (
  <div data-stub="Button" {...props}>{children}</div>
);

export const StubIcon = ({ children, ...props }: any) => (
  <div data-stub="Icon" {...props}>{children}</div>
);

// Export all stubs
export {
  StubButton,
  StubIcon
};
```

## Error Boundary Usage

Wrap components in error boundary for safe rendering:

```typescript
import { ComponentErrorBoundary } from './generated/ErrorBoundary';

function App() {
  return (
    <ComponentErrorBoundary fallback={<div>Error loading component</div>}>
      <MyComponent />
    </ComponentErrorBoundary>
  );
}
```

## Console Logging

When stubs are rendered with debug logs:

```
[Stub] Button rendered with props: { onClick: [Function], disabled: false }
```

Dependency analysis also logs:

```
🔍 [Dependency Analysis] Starting analysis...
📦 Available files: 5
🧩 Components to analyze: 3

📄 Analyzing component: App
  📥 Import: "./Button" (named)
    ✅ Resolved relative import
  
📄 Analyzing component: Home  
  📥 Import: "./MissingCard" (named)
    ❌ Unresolved relative import
    🔧 Creating stubs for: [Card]

📊 [Dependency Analysis] Summary:
  ✅ Resolved: 4
  ❌ Unresolved: 1
  📦 External packages: 2
  🔧 Stubs generated: 1
```

## Best Practices

1. **Always Analyze First** - Run dependency analysis before rendering
2. **Use Error Boundaries** - Wrap components for safety
3. **Enable Debug Logs** - Use `addDebugLogs: true` during development
4. **Preserve Props & Children** - Keep both enabled for compatibility
5. **Track External Packages** - Install missing npm packages
6. **Regenerate Stubs** - Update stubs when imports change

## Integration

### With File Upload API

```typescript
// 1. Upload files
const uploadResult = await fetch('/api/ingest-code', { ... });
const { extractionPath } = await uploadResult.json();

// 2. Analyze dependencies
const depsResult = await fetch('/api/analyze-dependencies', {
  method: 'POST',
  body: JSON.stringify({ sessionId: extractionPath }),
});

const { data } = await depsResult.json();

// 3. Use stubs
console.log(`Generated ${data.stubs.length} stubs`);
// Save stub code or use in rendering
```

### With Component Analysis

```typescript
// Analyze all components first
const components = await analyzeAllComponents(files);

// Then analyze dependencies
const deps = analyzeDependencies(components, files);

// Generate stubs for unresolved
if (deps.unresolved.length > 0) {
  const stubs = generateStubRegistry(deps.stubs);
  // Use stubs for rendering
}
```

## TypeScript Types

```typescript
interface StubComponent {
  name: string;
  source: string;
  stubCode: string;
  isResolved: boolean;
  usedInComponents: string[];
}

interface ImportResolution {
  importPath: string;
  specifiers: string[];
  isResolved: boolean;
  isExternal: boolean;
  isRelative: boolean;
  resolvedPath?: string;
}

interface DependencyAnalysis {
  resolved: ImportResolution[];
  unresolved: ImportResolution[];
  stubs: StubComponent[];
  externalPackages: string[];
}
```

## API Endpoints

**POST** `/api/analyze-dependencies`

- Analyze dependencies for a session
- Generate stubs for unresolved imports
- Return stub registry code

See [app/api/analyze-dependencies/route.ts](../../app/api/analyze-dependencies/route.ts) for implementation.

## Limitations

- Only analyzes static imports (not dynamic `import()`)
- Assumes standard file extensions (.ts, .tsx, .js, .jsx)
- Does not resolve webpack aliases or custom resolvers
- External packages always considered resolved (install manually)

## Future Enhancements

- [ ] Dynamic import support
- [ ] Webpack alias resolution
- [ ] Package.json validation
- [ ] Automatic npm package installation
- [ ] Stub customization per component
- [ ] Integration with bundlers

## License

Part of DesignDiff AI project.

