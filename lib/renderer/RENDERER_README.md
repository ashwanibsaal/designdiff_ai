# Synthetic Rendering Pipeline

A comprehensive system for rendering React components in isolation with automatic provider wrapping, mock data generation, and visual/structural capture.

## Overview

The rendering pipeline takes React components from source code and renders them in a headless browser environment, capturing:
- 📸 **Screenshots** (PNG, base64 encoded)
- 🎨 **Computed styles** (CSS properties for every element)
- 📏 **Bounding boxes** (Position and dimensions)
- 🏗️ **DOM structure** (Complete element tree)

## Architecture

```
Component Source
      ↓
AST Analysis (detect hooks, props, imports)
      ↓
Mock Provider Generation (based on hooks)
      ↓
Component Wrapping (with providers + stubs)
      ↓
Playwright Rendering (headless browser)
      ↓
Capture (screenshot + styles + DOM)
```

## Features

### 1. **Automatic Provider Injection**
Detects hooks and automatically wraps components with appropriate mock providers:
- `useContext` → `MockContextProvider`
- `useRouter` → `MockRouterProvider` (Next.js)
- `useQuery` → `MockQueryProvider` (React Query)

### 2. **Mock Prop Generation**
Automatically generates realistic mock props based on TypeScript types or usage patterns.

### 3. **Dependency Stubbing**
Generates stub components for unresolved imports to prevent runtime crashes:
```tsx
export const StubButton = ({ children, ...props }) => (
  <div data-stub="Button" {...props}>{children}</div>
);
```

### 4. **Isolated Rendering**
Each component is rendered in a clean browser context with:
- Custom viewport size
- No external dependencies
- Controlled environment

## Usage

### Basic Rendering

```typescript
import { renderReactComponent } from '@/lib/renderer';

const result = await renderReactComponent({
  filePath: '/path/to/component.tsx',
  componentName: 'MyComponent',
  renderOptions: {
    width: 1280,
    height: 720,
    captureScreenshot: true,
    captureStyles: true,
  },
});

console.log(result.success);
console.log(result.screenshot); // Base64 PNG
console.log(result.dom); // DOM structure with styles
```

### Render All Components in Session

```typescript
import { renderSessionComponents } from '@/lib/renderer';

const results = await renderSessionComponents(
  '/tmp/session-id',
  {
    width: 1920,
    height: 1080,
  }
);

results.forEach(result => {
  console.log(`${result.componentName}: ${result.success ? '✅' : '❌'}`);
});
```

### Custom Mock Props

```typescript
const result = await renderReactComponent({
  filePath: './Button.tsx',
  componentName: 'Button',
  mockProps: {
    label: 'Click Me',
    onClick: () => console.log('clicked'),
    variant: 'primary',
  },
});
```

## API Endpoint

### POST `/api/render-component`

Render a specific component or all components in a session.

#### Request Body

```json
{
  "sessionId": "/tmp/designdiff-abc123",
  "filePath": "src/components/Button.tsx",
  "componentName": "Button",
  "mockProps": {
    "label": "Custom Label"
  },
  "renderAll": false,
  "options": {
    "width": 1280,
    "height": 720,
    "timeout": 30000,
    "captureScreenshot": true,
    "captureStyles": true,
    "captureBoundingBoxes": true
  }
}
```

#### Response

```json
{
  "success": true,
  "data": {
    "componentName": "Button",
    "screenshot": "iVBORw0KGgoAAAANSUhEUgAA...",
    "dom": {
      "tag": "div",
      "boundingBox": {
        "x": 640,
        "y": 360,
        "width": 120,
        "height": 40
      },
      "computedStyles": {
        "display": "flex",
        "backgroundColor": "rgb(37, 99, 235)",
        "color": "rgb(255, 255, 255)"
      },
      "children": [...]
    },
    "errors": [],
    "warnings": [],
    "renderTime": 1245,
    "analysis": {
      "componentType": "arrow",
      "propsCount": 3,
      "hooksCount": 2,
      "importsCount": 5
    },
    "generatedProps": {
      "label": "Mock Label",
      "variant": "primary"
    },
    "providersCount": 1
  }
}
```

### Render All Components

```json
{
  "sessionId": "/tmp/designdiff-abc123",
  "renderAll": true
}
```

Response includes summary and array of all rendered components.

### DELETE `/api/render-component`

Close the Playwright browser instance and cleanup resources.

```bash
curl -X DELETE http://localhost:3000/api/render-component
```

## Core Modules

### 1. `rendering-types.ts`
Type definitions for the entire rendering pipeline.

### 2. `mock-provider-generator.ts`
- Analyzes detected hooks
- Generates appropriate mock providers
- Wraps components with provider hierarchy
- Creates renderable HTML files

### 3. `playwright-renderer.ts`
- Manages Playwright browser instance
- Loads and renders components
- Captures screenshots
- Extracts DOM structure and computed styles
- Handles errors and warnings

### 4. `component-renderer.ts`
- Orchestrates the entire pipeline
- Prepares component bundles
- Coordinates analysis → mocking → rendering
- Handles batch rendering

## Configuration

### Rendering Options

```typescript
interface RenderingOptions {
  width?: number;              // Viewport width (default: 1280)
  height?: number;             // Viewport height (default: 720)
  timeout?: number;            // Render timeout in ms (default: 30000)
  waitForStyles?: boolean;     // Wait for styles to settle (default: true)
  captureScreenshot?: boolean; // Capture PNG screenshot (default: true)
  captureStyles?: boolean;     // Extract computed styles (default: true)
  captureBoundingBoxes?: boolean; // Capture bounding boxes (default: true)
}
```

## Performance

- **Browser Reuse**: Single browser instance is reused across renders
- **Parallel Processing**: Components can be rendered sequentially or in batches
- **Timeout Protection**: Each render has a configurable timeout
- **Resource Cleanup**: Automatic cleanup of temporary files and browser resources

## Limitations

1. **Dynamic Imports**: Dynamic imports are not fully supported
2. **Server Components**: Next.js Server Components must be converted to client components
3. **External APIs**: API calls will fail unless mocked
4. **Authentication**: Auth-protected components need manual provider mocking
5. **Canvas/WebGL**: Limited support for canvas-based rendering

## Error Handling

The renderer captures multiple types of errors:
- **Parse Errors**: Invalid source code
- **Render Errors**: Runtime errors during rendering
- **Timeout Errors**: Component takes too long to render
- **Browser Errors**: Playwright/browser failures

All errors are logged and included in the response:

```typescript
{
  success: false,
  errors: [
    "TypeError: Cannot read property 'map' of undefined",
    "Component timeout after 30000ms"
  ],
  warnings: [
    "Missing prop: userId"
  ]
}
```

## Console Logging

The renderer provides extensive console logging:

```
🎨 [Component Renderer] Starting render process...
⏰ Time: 2026-01-17T...
📂 File: src/Button.tsx
🏷️  Component: Button

🔍 Analyzing component...
✅ Found 1 component(s)
🎯 Selected component: Button

🎲 Generating mock props...
✅ Generated 3 prop(s)

🔌 Generating providers...
✅ Generated 1 provider(s)

🎁 Wrapping component...
✅ Component wrapped successfully

📄 Generating HTML...
✅ HTML file generated

🎭 Starting Playwright render...
🌐 Launching Playwright browser...
✅ Browser launched
📄 Creating new page...
💾 Writing HTML to: /tmp/render-1737160000000.html
🔗 Loading HTML...
⏳ Waiting for component to render...
✅ Component rendered
📸 Capturing screenshot...
✅ Screenshot captured (45678 bytes)
📊 Extracting DOM structure...
✅ DOM structure extracted
🗑️  Temp file cleaned up
📄 Page closed

✅ [Component Renderer] Render process complete
📊 Result: Success
⏱️  Render time: 1245ms
```

## Best Practices

1. **Batch Processing**: Use `renderSessionComponents()` for multiple components
2. **Custom Props**: Provide custom props for better visual coverage
3. **Viewport Sizes**: Test multiple viewport sizes for responsive components
4. **Error Recovery**: Always handle errors gracefully
5. **Browser Cleanup**: Call `DELETE /api/render-component` after batch operations

## Examples

### Example 1: Simple Button

```typescript
// Button.tsx
export const Button = ({ label, onClick }) => (
  <button onClick={onClick}>{label}</button>
);

// Render
const result = await renderReactComponent({
  filePath: './Button.tsx',
  componentName: 'Button',
});
// Screenshot and styles captured automatically
```

### Example 2: Component with Hooks

```typescript
// UserProfile.tsx
import { useState, useContext } from 'react';

export const UserProfile = ({ userId }) => {
  const [loading, setLoading] = useState(false);
  const user = useContext(UserContext);
  
  return <div>{user.name}</div>;
};

// Render (automatically wraps with MockContextProvider)
const result = await renderReactComponent({
  filePath: './UserProfile.tsx',
});
```

### Example 3: Complex Component

```typescript
import { renderReactComponent } from '@/lib/renderer';

const result = await renderReactComponent({
  filePath: './Dashboard.tsx',
  componentName: 'Dashboard',
  mockProps: {
    user: {
      id: '123',
      name: 'John Doe',
      email: 'john@example.com',
    },
    widgets: ['sales', 'analytics', 'users'],
  },
  renderOptions: {
    width: 1920,
    height: 1080,
    timeout: 60000,
  },
});

if (result.success) {
  // Save screenshot
  const buffer = Buffer.from(result.screenshot, 'base64');
  fs.writeFileSync('dashboard.png', buffer);
  
  // Analyze layout
  console.log('Component dimensions:', result.dom.boundingBox);
  console.log('Background color:', result.dom.computedStyles.backgroundColor);
}
```

## Troubleshooting

### Component Not Rendering

1. Check for syntax errors in source code
2. Verify all imports are resolvable
3. Ensure component exports are correct
4. Check console output for specific errors

### Missing Styles

1. Ensure styles are inline or imported in component
2. Check if external stylesheets are loaded
3. Verify CSS-in-JS libraries are compatible

### Timeout Errors

1. Increase timeout value
2. Check for infinite loops or async operations
3. Simplify component for testing

### Screenshot is Blank

1. Component might be rendering outside viewport
2. Check computed styles for `display: none` or `visibility: hidden`
3. Verify component is actually rendering content

## Future Enhancements

- [ ] Support for multiple browsers (Firefox, WebKit)
- [ ] Video recording of component interactions
- [ ] Accessibility tree capture
- [ ] Performance metrics (FCP, LCP, etc.)
- [ ] Interactive mode for debugging
- [ ] Snapshot testing integration
- [ ] Visual regression testing
- [ ] Network mocking for API calls

