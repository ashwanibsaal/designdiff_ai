/**
 * Mock Provider Generator
 * Generate mock context providers for hooks
 */

import type { HookInfo } from '../ast/analyzer-types';
import type { MockProvider } from './rendering-types';

/**
 * Common React hooks that need providers
 */
const HOOK_PROVIDERS: Record<string, MockProvider> = {
  useContext: {
    name: 'MockContextProvider',
    code: `
import React, { createContext } from 'react';

const MockContext = createContext({});

export const MockContextProvider = ({ children }) => (
  <MockContext.Provider value={{}}>
    {children}
  </MockContext.Provider>
);
`,
    required: true,
  },
  
  useRouter: {
    name: 'MockRouterProvider',
    code: `
import React from 'react';

const mockRouter = {
  push: () => {},
  replace: () => {},
  back: () => {},
  pathname: '/',
  query: {},
  asPath: '/',
};

export const MockRouterProvider = ({ children }) => {
  // Mock Next.js router
  return <div data-mock-router="true">{children}</div>;
};
`,
    required: true,
  },
  
  useQuery: {
    name: 'MockQueryProvider',
    code: `
import React from 'react';

export const MockQueryProvider = ({ children }) => (
  <div data-mock-query="true">{children}</div>
);
`,
    required: true,
  },
};

/**
 * Generate mock providers based on detected hooks
 */
export function generateMockProviders(hooks: HookInfo[]): MockProvider[] {
  const providers: MockProvider[] = [];
  const usedProviders = new Set<string>();

  console.log(`\n🔌 Generating mock providers for ${hooks.length} hooks...`);

  hooks.forEach((hook) => {
    console.log(`  📌 Hook: ${hook.name}`);
    
    if (HOOK_PROVIDERS[hook.name] && !usedProviders.has(hook.name)) {
      const provider = HOOK_PROVIDERS[hook.name];
      providers.push(provider);
      usedProviders.add(hook.name);
      console.log(`    ✅ Added provider: ${provider.name}`);
    }
  });

  // Always add a general wrapper provider
  if (providers.length === 0) {
    console.log('  ℹ️  No specific providers needed, using default wrapper');
    providers.push({
      name: 'DefaultWrapper',
      code: `
import React from 'react';

export const DefaultWrapper = ({ children }) => <>{children}</>;
`,
      required: false,
    });
  }

  console.log(`✅ Generated ${providers.length} provider(s)`);

  return providers;
}

/**
 * Wrap component code with providers
 */
export function wrapComponentWithProviders(
  componentCode: string,
  componentName: string,
  providers: MockProvider[]
): string {
  console.log(`\n🎁 Wrapping component "${componentName}" with providers...`);
  
  let wrappedCode = `
import React from 'react';
import ReactDOM from 'react-dom/client';

// Component code
${componentCode}

// Mock providers
${providers.map(p => p.code).join('\n')}

// Wrapped component
const WrappedComponent = (props) => {
`;

  // Nest providers
  providers.forEach((provider, index) => {
    wrappedCode += `  ${'  '.repeat(index)}<${provider.name}>\n`;
  });

  wrappedCode += `  ${'  '.repeat(providers.length)}<${componentName} {...props} />\n`;

  // Close providers
  providers.reverse().forEach((provider, index) => {
    wrappedCode += `  ${'  '.repeat(providers.length - index - 1)}</${provider.name}>\n`;
  });

  wrappedCode += `};

export default WrappedComponent;
`;

  console.log('✅ Component wrapped successfully');

  return wrappedCode;
}

/**
 * Generate a complete renderable HTML file
 */
export function generateRenderableHTML(
  componentBundle: string,
  props: Record<string, any>,
  componentName: string
): string {
  console.log(`\n📄 Generating HTML file for "${componentName}"...`);
  
  const propsJson = JSON.stringify(props, null, 2);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Render: ${componentName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
        'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    #root {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  
  <script type="module">
    // Component bundle
    ${componentBundle}
    
    // Props
    const props = ${propsJson};
    
    // Render
    const root = document.getElementById('root');
    const element = React.createElement(WrappedComponent, props);
    
    // Use React 18 createRoot
    if (ReactDOM.createRoot) {
      const reactRoot = ReactDOM.createRoot(root);
      reactRoot.render(element);
    } else {
      ReactDOM.render(element, root);
    }
    
    // Signal ready
    window.__RENDER_READY__ = true;
    console.log('Component rendered successfully');
  </script>
  
  <!-- React from CDN -->
  <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
</body>
</html>`;

  console.log('✅ HTML file generated');

  return html;
}

