/**
 * Component Analyzer Usage Examples
 */

import {
  analyzeReactComponent,
  analyzeReactFile,
  containsReactComponents,
  getComponentNames,
} from './component-analyzer';

/**
 * Example 1: Analyze a simple function component
 */
export async function exampleAnalyzeFunctionComponent() {
  const sourceCode = `
    import React from 'react';
    import { Button } from './components';

    interface Props {
      title: string;
      count: number;
      onSubmit?: () => void;
    }

    export function MyComponent({ title, count, onSubmit }: Props) {
      const [value, setValue] = React.useState(0);
      
      React.useEffect(() => {
        console.log('Component mounted');
      }, []);

      return (
        <div className="container">
          <h1>{title}</h1>
          <p>Count: {count}</p>
          <Button onClick={onSubmit}>Submit</Button>
        </div>
      );
    }
  `;

  const analysis = analyzeReactComponent(sourceCode);

  console.log('Component Analysis:');
  console.log('- Name:', analysis?.name);
  console.log('- Props:', analysis?.props);
  console.log('- Hooks:', analysis?.hooks);
  console.log('- Imports:', analysis?.imports);
  console.log('- JSX Tree:', JSON.stringify(analysis?.jsxTree, null, 2));

  return analysis;
}

/**
 * Example 2: Analyze an arrow function component
 */
export async function exampleAnalyzeArrowComponent() {
  const sourceCode = `
    import React, { useState, useCallback } from 'react';

    const UserCard = ({ name, email, age = 18 }) => {
      const [isExpanded, setIsExpanded] = useState(false);

      const handleClick = useCallback(() => {
        setIsExpanded(!isExpanded);
      }, [isExpanded]);

      return (
        <div onClick={handleClick}>
          <h2>{name}</h2>
          {isExpanded && (
            <>
              <p>{email}</p>
              <p>Age: {age}</p>
            </>
          )}
        </div>
      );
    };

    export default UserCard;
  `;

  const analysis = analyzeReactComponent(sourceCode);

  console.log('Arrow Component Analysis:');
  console.log('- Name:', analysis?.name);
  console.log('- Component Type:', analysis?.componentType);
  console.log('- Export Type:', analysis?.exportType);
  console.log('- Props:', analysis?.props.map(p => `${p.name}: ${p.type}`));
  console.log('- Hooks:', analysis?.hooks.map(h => h.name));

  return analysis;
}

/**
 * Example 3: Analyze a file with multiple components
 */
export async function exampleAnalyzeMultipleComponents() {
  const sourceCode = `
    import React from 'react';

    export const Header = ({ title }) => (
      <header>
        <h1>{title}</h1>
      </header>
    );

    export function Footer({ copyright }) {
      return (
        <footer>
          <p>{copyright}</p>
        </footer>
      );
    }

    const Layout = ({ children }) => {
      return (
        <div className="layout">
          <Header title="My App" />
          <main>{children}</main>
          <Footer copyright="2026" />
        </div>
      );
    };

    export default Layout;
  `;

  const analysis = analyzeReactFile(sourceCode, 'Layout.tsx');

  console.log('File Analysis:');
  console.log('- Components found:', analysis.components.length);
  
  analysis.components.forEach((component, index) => {
    console.log(`\nComponent ${index + 1}:`);
    console.log('  - Name:', component.name);
    console.log('  - Type:', component.componentType);
    console.log('  - Export:', component.exportType);
    console.log('  - Props:', component.props.length);
  });

  return analysis;
}

/**
 * Example 4: Quick check if file contains components
 */
export function exampleQuickCheck() {
  const reactFile = `
    export const Button = () => <button>Click me</button>;
  `;

  const regularFile = `
    export function calculateSum(a, b) {
      return a + b;
    }
  `;

  console.log('Has components (React):', containsReactComponents(reactFile)); // true
  console.log('Has components (Regular):', containsReactComponents(regularFile)); // false
}

/**
 * Example 5: Extract component names
 */
export function exampleExtractNames() {
  const sourceCode = `
    export const Header = () => <div>Header</div>;
    export function Sidebar() { return <aside>Sidebar</aside>; }
    const Footer = () => <footer>Footer</footer>;
    export default Footer;
  `;

  const names = getComponentNames(sourceCode);
  console.log('Component names:', names); // ['Header', 'Sidebar', 'Footer']

  return names;
}

/**
 * Example 6: Analyze TypeScript component with complex props
 */
export async function exampleAnalyzeTypeScriptComponent() {
  const sourceCode = `
    import React, { ReactNode } from 'react';

    type Theme = 'light' | 'dark';

    interface CardProps {
      title: string;
      description?: string;
      theme?: Theme;
      children: ReactNode;
      onClose: () => void;
    }

    export const Card: React.FC<CardProps> = ({
      title,
      description,
      theme = 'light',
      children,
      onClose
    }) => {
      return (
        <div className={\`card card-\${theme}\`}>
          <div className="card-header">
            <h3>{title}</h3>
            <button onClick={onClose}>×</button>
          </div>
          {description && <p>{description}</p>}
          <div className="card-body">
            {children}
          </div>
        </div>
      );
    };
  `;

  const analysis = analyzeReactComponent(sourceCode);

  console.log('TypeScript Component Analysis:');
  console.log('Props:');
  analysis?.props.forEach(prop => {
    console.log(`  - ${prop.name}: ${prop.type}`, 
      prop.required ? '(required)' : '(optional)',
      prop.defaultValue ? `= ${prop.defaultValue}` : ''
    );
  });

  return analysis;
}

/**
 * Example 7: Batch analyze multiple files
 */
export async function exampleBatchAnalysis(files: { path: string; content: string }[]) {
  const results = files.map(file => {
    return analyzeReactFile(file.content, file.path);
  });

  const summary = {
    totalFiles: results.length,
    totalComponents: results.reduce((sum, r) => sum + r.components.length, 0),
    filesWithErrors: results.filter(r => r.errors.length > 0).length,
    componentsByType: {
      function: 0,
      arrow: 0,
      class: 0,
    },
  };

  results.forEach(result => {
    result.components.forEach(component => {
      if (component.componentType !== 'unknown') {
        summary.componentsByType[component.componentType]++;
      }
    });
  });

  console.log('Batch Analysis Summary:', summary);

  return { results, summary };
}

// Run examples if this file is executed directly
if (require.main === module) {
  (async () => {
    console.log('=== Example 1: Function Component ===');
    await exampleAnalyzeFunctionComponent();

    console.log('\n=== Example 2: Arrow Component ===');
    await exampleAnalyzeArrowComponent();

    console.log('\n=== Example 3: Multiple Components ===');
    await exampleAnalyzeMultipleComponents();

    console.log('\n=== Example 4: Quick Check ===');
    exampleQuickCheck();

    console.log('\n=== Example 5: Extract Names ===');
    exampleExtractNames();

    console.log('\n=== Example 6: TypeScript Component ===');
    await exampleAnalyzeTypeScriptComponent();
  })();
}

