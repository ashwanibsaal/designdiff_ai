/**
 * Component Fingerprint API
 * POST /api/fingerprint - Generate fingerprints for rendered components
 */

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { renderReactComponent, renderSessionComponents, generateFingerprint, generateFingerprints, compareFingerprints } from '@/lib/renderer';
import type { FingerprintOptions } from '@/lib/renderer/fingerprint-types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST - Generate fingerprints
 */
export async function POST(request: NextRequest) {
  console.log('\n🔍 [Fingerprint API] Received fingerprint generation request');
  console.log('⏰ Timestamp:', new Date().toISOString());
  
  try {
    const body = await request.json();
    console.log('📦 Request body:', JSON.stringify(body, null, 2));
    
    const {
      sessionId,
      filePath,
      componentName,
      generateAll = false,
      compare = false,
      compareWith,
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
    
    // Construct full session path
    // sessionId can be either just the session name or the full path
    const sessionPath = sessionId.includes(path.sep) 
      ? sessionId  // Already a full path
      : path.join(process.cwd(), '.tmp', sessionId);  // Just session name, construct path
    
    console.log('🔍 Checking session path:', sessionPath);
    
    if (!fs.existsSync(sessionPath)) {
      console.error('❌ Session not found:', sessionPath);
      console.error('   SessionId provided:', sessionId);
      return NextResponse.json(
        { success: false, error: 'Session not found. The upload session may have expired.' },
        { status: 404 }
      );
    }
    
    console.log('✅ Session validated:', sessionPath);
    
    const fingerprintOptions: FingerprintOptions = {
      includeText: options.includeText !== false,
      normalizeColors: options.normalizeColors !== false,
      colorTolerance: options.colorTolerance || 10,
      minElementSize: options.minElementSize || 1,
    };
    
    console.log('⚙️  Fingerprint options:', fingerprintOptions);
    
    // Generate fingerprints for all components in session
    if (generateAll) {
      console.log('\n🔍 Generating fingerprints for ALL components...');
      
      // First render all components
      const renderResults = await renderSessionComponents(sessionPath, {
        captureScreenshot: false, // Don't need screenshots for fingerprinting
        captureStyles: true,
        captureBoundingBoxes: true,
      });
      
      console.log(`✅ Rendered ${renderResults.length} component(s)`);
      
      // Generate fingerprints
      const fingerprints = generateFingerprints(
        renderResults.filter(r => r.success),
        fingerprintOptions
      );
      
      console.log(`✅ Generated ${fingerprints.length} fingerprint(s)`);
      
      // Prepare response summary
      const summary = fingerprints.map(fp => ({
        componentName: fp.componentName,
        hash: fp.hash,
        role: fp.semantic.role,
        roleConfidence: fp.semantic.roleConfidence,
        complexity: fp.visual.complexity.complexityScore,
        colors: fp.visual.colors.primary.length,
        interactivity: fp.semantic.interactivity.interactionLevel,
      }));
      
      console.log('📤 Response prepared');
      console.log('📊 Summary:', JSON.stringify(summary, null, 2));
      
      return NextResponse.json({
        success: true,
        data: {
          summary: {
            totalComponents: fingerprints.length,
            averageComplexity: Math.round(
              fingerprints.reduce((sum, fp) => sum + fp.visual.complexity.complexityScore, 0) / fingerprints.length
            ),
            roles: Array.from(new Set(fingerprints.map(fp => fp.semantic.role))),
          },
          fingerprints,
        },
      });
    }
    
    // Generate fingerprint for specific component
    if (!filePath) {
      console.error('❌ Missing filePath');
      return NextResponse.json(
        { success: false, error: 'filePath is required when generateAll is false' },
        { status: 400 }
      );
    }
    
    console.log('\n🔍 Generating fingerprint for specific component...');
    console.log('📂 File:', filePath);
    console.log('🏷️  Component:', componentName || 'auto-detect');
    
    // Render component
    const renderResult = await renderReactComponent({
      filePath: fs.existsSync(filePath) ? filePath : path.join(sessionPath, filePath),
      componentName,
      renderOptions: {
        captureScreenshot: false,
        captureStyles: true,
        captureBoundingBoxes: true,
      },
    });
    
    if (!renderResult.success) {
      console.error('❌ Render failed:', renderResult.errors);
      return NextResponse.json(
        { success: false, error: 'Failed to render component', details: renderResult.errors },
        { status: 500 }
      );
    }
    
    console.log('✅ Component rendered successfully');
    
    // Generate fingerprint
    const fingerprint = generateFingerprint(
      renderResult,
      renderResult.componentName,
      fingerprintOptions
    );
    
    console.log('✅ Fingerprint generated');
    console.log('🔑 Hash:', fingerprint.hash);
    
    // Compare with another component if requested
    let comparison = undefined;
    if (compare && compareWith) {
      console.log('\n🔬 Comparing with:', compareWith);
      
      // Render comparison component
      const compareRenderResult = await renderReactComponent({
        filePath: fs.existsSync(compareWith) ? compareWith : path.join(sessionPath, compareWith),
        renderOptions: {
          captureScreenshot: false,
          captureStyles: true,
          captureBoundingBoxes: true,
        },
      });
      
      if (compareRenderResult.success) {
        const compareFingerprint = generateFingerprint(
          compareRenderResult,
          compareRenderResult.componentName,
          fingerprintOptions
        );
        
        comparison = compareFingerprints(fingerprint, compareFingerprint);
        console.log(`✅ Comparison complete: ${comparison.score}% similar`);
      } else {
        console.warn('⚠️  Failed to render comparison component');
      }
    }
    
    // Prepare response
    const response = {
      success: true,
      data: {
        fingerprint,
        comparison,
        summary: {
          componentName: fingerprint.componentName,
          hash: fingerprint.hash,
          role: fingerprint.semantic.role,
          roleConfidence: Math.round(fingerprint.semantic.roleConfidence * 100),
          visualComplexity: fingerprint.visual.complexity.complexityScore,
          colors: fingerprint.visual.colors.primary.length,
          textLength: fingerprint.semantic.content.totalTextLength,
          interactivity: fingerprint.semantic.interactivity.interactionLevel,
          isClickable: fingerprint.semantic.interactivity.isClickable,
          dimensions: {
            width: fingerprint.visual.layout.width,
            height: fingerprint.visual.layout.height,
            aspectRatio: fingerprint.visual.layout.aspectRatio,
          },
        },
      },
    };
    
    console.log('📤 Response prepared');
    console.log('📊 Summary:', JSON.stringify(response.data.summary, null, 2));
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('\n❌ [Fingerprint API] Error:', error);
    console.error('Stack:', error instanceof Error ? error.stack : 'N/A');
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error during fingerprinting',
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
    endpoint: '/api/fingerprint',
    method: 'POST',
    description: 'Generate visual and semantic fingerprints for React components',
    features: {
      visual: [
        'Color palette extraction',
        'Typography analysis (font sizes, families, weights)',
        'Border and shape detection',
        'Layout and dimensions',
        'Visual complexity scoring',
      ],
      semantic: [
        'Component role classification (button, input, card, etc.)',
        'Text content extraction',
        'Interactivity detection',
        'Structural analysis',
        'Pattern detection',
      ],
      comparison: [
        'Visual similarity calculation',
        'Semantic similarity calculation',
        'Overall similarity score (0-100)',
        'Difference detection',
      ],
    },
    requestBody: {
      sessionId: 'string (required) - Session ID from /api/ingest-code',
      filePath: 'string (optional) - Specific file path within session',
      componentName: 'string (optional) - Specific component name',
      generateAll: 'boolean (optional) - Generate fingerprints for all components',
      compare: 'boolean (optional) - Compare with another component',
      compareWith: 'string (optional) - File path of component to compare with',
      options: {
        includeText: 'boolean (optional, default: true) - Include text in fingerprint',
        normalizeColors: 'boolean (optional, default: true) - Normalize similar colors',
        colorTolerance: 'number (optional, default: 10) - Color similarity tolerance',
        minElementSize: 'number (optional, default: 1) - Minimum element size',
      },
    },
    response: {
      success: 'boolean',
      data: {
        fingerprint: {
          componentName: 'string',
          timestamp: 'string',
          version: 'string',
          hash: 'string',
          visual: 'VisualFeatures',
          semantic: 'SemanticFeatures',
          vectorRepresentation: 'number[]',
        },
        comparison: 'FingerprintComparison (if compare=true)',
        summary: {
          role: 'string',
          roleConfidence: 'number',
          visualComplexity: 'number (0-100)',
          colors: 'number',
          interactivity: 'string',
        },
      },
    },
    examples: [
      {
        description: 'Generate fingerprint for specific component',
        request: {
          sessionId: '/tmp/designdiff-abc123',
          filePath: 'src/components/Button.tsx',
          componentName: 'Button',
        },
      },
      {
        description: 'Generate fingerprints for all components',
        request: {
          sessionId: '/tmp/designdiff-abc123',
          generateAll: true,
        },
      },
      {
        description: 'Generate and compare two components',
        request: {
          sessionId: '/tmp/designdiff-abc123',
          filePath: 'src/Button.tsx',
          compare: true,
          compareWith: 'src/ButtonV2.tsx',
        },
      },
    ],
  });
}

