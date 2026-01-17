/**
 * Component Rendering API
 * POST /api/render-component - Render a React component with screenshots and styles
 */

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { renderReactComponent, renderSessionComponents, closeBrowser } from '@/lib/renderer';
import type { ComponentRenderRequest } from '@/lib/renderer/component-renderer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow up to 60 seconds for rendering

/**
 * POST - Render a specific component or all components in a session
 */
export async function POST(request: NextRequest) {
  console.log('\n🎨 [Render API] Received render request');
  console.log('⏰ Timestamp:', new Date().toISOString());
  
  try {
    const body = await request.json();
    console.log('📦 Request body:', JSON.stringify(body, null, 2));
    
    const { 
      sessionId, 
      filePath, 
      componentName, 
      mockProps,
      renderAll = false,
      options = {}
    } = body;
    
    // Validate session
    if (!sessionId) {
      console.error('❌ Missing sessionId');
      return NextResponse.json(
        { success: false, error: 'sessionId is required' },
        { status: 400 }
      );
    }
    
    // Validate session path
    if (!fs.existsSync(sessionId)) {
      console.error('❌ Session not found:', sessionId);
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }
    
    console.log('✅ Session validated:', sessionId);
    
    // Render all components in session
    if (renderAll) {
      console.log('\n🎬 Rendering ALL components in session...');
      
      const results = await renderSessionComponents(sessionId, {
        width: options.width || 1280,
        height: options.height || 720,
        timeout: options.timeout || 30000,
        captureScreenshot: options.captureScreenshot !== false,
        captureStyles: options.captureStyles !== false,
        captureBoundingBoxes: options.captureBoundingBoxes !== false,
      });
      
      console.log(`✅ Rendered ${results.length} component(s)`);
      
      // Prepare response (without full screenshots to reduce size)
      const response = results.map(result => ({
        componentName: result.componentName,
        success: result.success,
        hasScreenshot: !!result.screenshot,
        screenshotSize: result.screenshot ? result.screenshot.length : 0,
        boundingBox: result.dom.boundingBox,
        errors: result.errors,
        warnings: result.warnings,
        renderTime: result.renderTime,
        propsCount: Object.keys(result.generatedProps).length,
        hooksCount: result.componentAnalysis.hooks.length,
      }));
      
      console.log('📤 Response prepared (summary only)');
      console.log('📊 Summary:', JSON.stringify(response, null, 2));
      
      return NextResponse.json({
        success: true,
        data: {
          summary: {
            totalComponents: results.length,
            successful: results.filter(r => r.success).length,
            failed: results.filter(r => !r.success).length,
            totalRenderTime: results.reduce((sum, r) => sum + r.renderTime, 0),
          },
          results: response,
          fullResults: results, // Include full results with screenshots
        },
      });
    }
    
    // Render specific component
    if (!filePath) {
      console.error('❌ Missing filePath');
      return NextResponse.json(
        { success: false, error: 'filePath is required when renderAll is false' },
        { status: 400 }
      );
    }
    
    console.log('\n🎬 Rendering specific component...');
    console.log('📂 File:', filePath);
    console.log('🏷️  Component:', componentName || 'auto-detect');
    
    // Construct full path
    const fullPath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(sessionId, filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.error('❌ File not found:', fullPath);
      return NextResponse.json(
        { success: false, error: 'File not found' },
        { status: 404 }
      );
    }
    
    console.log('✅ File exists:', fullPath);
    
    // Prepare render request
    const renderRequest: ComponentRenderRequest = {
      filePath: fullPath,
      componentName,
      mockProps,
      renderOptions: {
        width: options.width || 1280,
        height: options.height || 720,
        timeout: options.timeout || 30000,
        captureScreenshot: options.captureScreenshot !== false,
        captureStyles: options.captureStyles !== false,
        captureBoundingBoxes: options.captureBoundingBoxes !== false,
      },
    };
    
    console.log('⚙️  Render options:', renderRequest.renderOptions);
    
    // Render component
    const result = await renderReactComponent(renderRequest);
    
    console.log('\n✅ [Render API] Render complete');
    console.log('📊 Result:', {
      componentName: result.componentName,
      success: result.success,
      hasScreenshot: !!result.screenshot,
      screenshotSize: result.screenshot ? result.screenshot.length : 0,
      errorsCount: result.errors.length,
      warningsCount: result.warnings.length,
      renderTime: result.renderTime,
    });
    
    // Prepare response
    const response = {
      success: result.success,
      data: {
        componentName: result.componentName,
        screenshot: result.screenshot,
        dom: result.dom,
        errors: result.errors,
        warnings: result.warnings,
        renderTime: result.renderTime,
        analysis: {
          componentType: result.componentAnalysis.componentType,
          propsCount: result.componentAnalysis.props.length,
          hooksCount: result.componentAnalysis.hooks.length,
          importsCount: result.componentAnalysis.imports.length,
        },
        generatedProps: result.generatedProps,
        providersCount: result.bundle.providers.length,
      },
    };
    
    console.log('📤 Response prepared');
    console.log('📊 Response summary:', JSON.stringify({
      ...response,
      data: {
        ...response.data,
        screenshot: response.data.screenshot ? `[base64: ${response.data.screenshot.length} chars]` : undefined,
      }
    }, null, 2));
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('\n❌ [Render API] Error:', error);
    console.error('Stack:', error instanceof Error ? error.stack : 'N/A');
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error during rendering',
      },
      { status: 500 }
    );
  }
}

/**
 * GET - Get API documentation
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/render-component',
    method: 'POST',
    description: 'Render React components in isolation with screenshots and computed styles',
    requestBody: {
      sessionId: 'string (required) - Session ID from /api/ingest-code',
      filePath: 'string (optional) - Specific file path within session',
      componentName: 'string (optional) - Specific component name to render',
      mockProps: 'object (optional) - Custom props to pass to component',
      renderAll: 'boolean (optional) - Render all components in session',
      options: {
        width: 'number (optional, default: 1280) - Viewport width',
        height: 'number (optional, default: 720) - Viewport height',
        timeout: 'number (optional, default: 30000) - Render timeout in ms',
        captureScreenshot: 'boolean (optional, default: true) - Capture PNG screenshot',
        captureStyles: 'boolean (optional, default: true) - Capture computed styles',
        captureBoundingBoxes: 'boolean (optional, default: true) - Capture bounding boxes',
      },
    },
    response: {
      success: 'boolean',
      data: {
        componentName: 'string',
        screenshot: 'string (base64 encoded PNG)',
        dom: {
          tag: 'string',
          boundingBox: 'BoundingBox',
          computedStyles: 'Record<string, string>',
          children: 'ElementData[]',
        },
        errors: 'string[]',
        warnings: 'string[]',
        renderTime: 'number (ms)',
        analysis: 'ComponentAnalysis',
        generatedProps: 'Record<string, any>',
      },
    },
    examples: [
      {
        description: 'Render specific component',
        request: {
          sessionId: '/tmp/designdiff-abc123',
          filePath: 'src/components/Button.tsx',
          componentName: 'Button',
        },
      },
      {
        description: 'Render all components in session',
        request: {
          sessionId: '/tmp/designdiff-abc123',
          renderAll: true,
        },
      },
      {
        description: 'Render with custom props',
        request: {
          sessionId: '/tmp/designdiff-abc123',
          filePath: 'src/App.tsx',
          mockProps: {
            title: 'Custom Title',
            count: 42,
          },
        },
      },
    ],
  });
}

/**
 * DELETE - Close browser and cleanup
 */
export async function DELETE() {
  console.log('\n🔒 [Render API] Closing browser...');
  
  try {
    await closeBrowser();
    console.log('✅ Browser closed successfully');
    
    return NextResponse.json({
      success: true,
      message: 'Browser closed',
    });
  } catch (error) {
    console.error('❌ Failed to close browser:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to close browser',
      },
      { status: 500 }
    );
  }
}

