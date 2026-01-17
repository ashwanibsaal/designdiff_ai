/**
 * Component Renderer Orchestrator
 * Ties together analysis, mock generation, provider wrapping, and rendering
 */

import fs from 'fs';
import path from 'path';
import { analyzeReactFile } from '../ast/component-analyzer';
import { inferProps } from '../ast/prop-inference';
import { generateMockProviders, wrapComponentWithProviders, generateRenderableHTML } from './mock-provider-generator';
import { renderComponent } from './playwright-renderer';
import type { RenderingOptions, ComponentBundle, RenderResult } from './rendering-types';
import type { ComponentAnalysis } from '../ast/analyzer-types';

export interface ComponentRenderRequest {
  filePath: string;
  componentName?: string;
  mockProps?: Record<string, any>;
  renderOptions?: RenderingOptions;
}

export interface ComponentRenderResult extends RenderResult {
  componentAnalysis: ComponentAnalysis;
  generatedProps: Record<string, any>;
  bundle: ComponentBundle;
}

/**
 * Prepare component for rendering
 */
export async function prepareComponentBundle(
  filePath: string,
  componentName?: string,
  mockProps?: Record<string, any>
): Promise<{ bundle: ComponentBundle; analysis: ComponentAnalysis }> {
  console.log(`\n🔧 [Component Renderer] Preparing component bundle...`);
  console.log(`📂 File: ${filePath}`);
  console.log(`🏷️  Component: ${componentName || 'auto-detect'}`);
  
  // Read source code
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  
  const sourceCode = fs.readFileSync(filePath, 'utf-8');
  console.log(`📄 Source code loaded (${sourceCode.length} bytes)`);
  
  // Analyze component
  console.log('\n🔍 Analyzing component...');
  const analysis = analyzeReactFile(sourceCode, filePath);
  
  if (analysis.components.length === 0) {
    throw new Error('No components found in file');
  }
  
  console.log(`✅ Found ${analysis.components.length} component(s)`);
  
  // Select component
  let targetComponent = analysis.components[0];
  if (componentName) {
    const found = analysis.components.find((c: ComponentAnalysis) => c.name === componentName);
    if (!found) {
      throw new Error(`Component "${componentName}" not found. Available: ${analysis.components.map((c: ComponentAnalysis) => c.name).join(', ')}`);
    }
    targetComponent = found;
  }
  
  console.log(`🎯 Selected component: ${targetComponent.name}`);
  
  // Generate mock props if not provided
  let finalProps = mockProps;
  if (!finalProps) {
    console.log('\n🎲 Generating mock props...');
    const inferred = inferProps(targetComponent);
    finalProps = inferred.props;
    console.log(`✅ Generated ${Object.keys(finalProps || {}).length} prop(s):`, finalProps);
  } else {
    console.log(`✅ Using provided props:`, finalProps);
  }
  
  // Generate mock providers based on hooks
  console.log('\n🔌 Generating providers...');
  const providers = generateMockProviders(targetComponent.hooks);
  
  // Wrap component with providers
  console.log('\n🎁 Wrapping component...');
  const wrappedCode = wrapComponentWithProviders(
    sourceCode,
    targetComponent.name,
    providers
  );
  
  // Generate stubs for unresolved imports (simplified)
  const stubsCode = `
// Stub components for unresolved imports
${targetComponent.imports
  .filter((imp: any) => !imp.source.startsWith('.') && imp.source !== 'react' && imp.source !== 'react-dom')
  .map((imp: any) => 
    imp.specifiers.map((spec: any) => 
      `export const ${spec.imported} = ({ children, ...props }) => <div data-stub="${spec.imported}" {...props}>{children}</div>;`
    ).join('\n')
  )
  .join('\n')}
`;
  
  console.log('✅ Bundle prepared');
  
  return {
    bundle: {
      componentCode: wrappedCode,
      mockProps: finalProps || {},
      providers,
      stubs: stubsCode,
    },
    analysis: targetComponent,
  };
}

/**
 * Render a React component in isolation
 */
export async function renderReactComponent(
  request: ComponentRenderRequest
): Promise<ComponentRenderResult> {
  console.log(`\n🎨 [Component Renderer] Starting render process...`);
  console.log('⏰ Time:', new Date().toISOString());
  
  try {
    // Prepare bundle
    const { bundle, analysis } = await prepareComponentBundle(
      request.filePath,
      request.componentName,
      request.mockProps
    );
    
    // Generate HTML
    console.log('\n📄 Generating HTML...');
    const html = generateRenderableHTML(
      bundle.componentCode + '\n' + bundle.stubs,
      bundle.mockProps,
      analysis.name
    );
    
    // Render with Playwright
    console.log('\n🎭 Starting Playwright render...');
    const renderResult = await renderComponent(
      html,
      analysis.name,
      request.renderOptions
    );
    
    // Combine results
    const result: ComponentRenderResult = {
      ...renderResult,
      componentAnalysis: analysis,
      generatedProps: bundle.mockProps,
      bundle,
    };
    
    console.log('\n✅ [Component Renderer] Render process complete');
    console.log(`📊 Result: ${result.success ? 'Success' : 'Failed'}`);
    
    return result;
    
  } catch (error) {
    console.error('❌ [Component Renderer] Render failed:', error);
    throw error;
  }
}

/**
 * Render multiple components from a session
 */
export async function renderSessionComponents(
  sessionPath: string,
  options?: RenderingOptions
): Promise<ComponentRenderResult[]> {
  console.log(`\n🎨 [Session Renderer] Rendering all components in session...`);
  console.log(`📂 Session path: ${sessionPath}`);
  
  const results: ComponentRenderResult[] = [];
  
  // Walk directory and find React files
  const files = walkDirectory(sessionPath, ['.tsx', '.jsx']);
  console.log(`📄 Found ${files.length} React file(s)`);
  
  for (const file of files) {
    console.log(`\n📝 Processing file: ${path.relative(sessionPath, file)}`);
    
    try {
      // Analyze to find components
      const sourceCode = fs.readFileSync(file, 'utf-8');
      const analysis = analyzeReactFile(sourceCode, file);
      
      console.log(`  Found ${analysis.components.length} component(s)`);
      
      // Render each component
      for (const component of analysis.components) {
        console.log(`  🎯 Rendering: ${component.name}`);
        
        try {
          const result = await renderReactComponent({
            filePath: file,
            componentName: component.name,
            renderOptions: options,
          });
          
          results.push(result);
          console.log(`  ✅ ${component.name} rendered successfully`);
          
        } catch (error) {
          console.error(`  ❌ Failed to render ${component.name}:`, error);
        }
      }
      
    } catch (error) {
      console.error(`  ❌ Failed to process file:`, error);
    }
  }
  
  console.log(`\n✅ [Session Renderer] Complete: ${results.length} component(s) rendered`);
  
  return results;
}

/**
 * Walk directory recursively
 */
function walkDirectory(dir: string, extensions: string[]): string[] {
  const files: string[] = [];
  
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      // Skip node_modules and hidden directories
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
        continue;
      }
      files.push(...walkDirectory(fullPath, extensions));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (extensions.includes(ext)) {
        files.push(fullPath);
      }
    }
  }
  
  return files;
}

