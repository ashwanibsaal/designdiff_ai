import { NextRequest, NextResponse } from 'next/server';
import { analyzeReactFile, readFileContent } from '@/lib/ast';
import path from 'path';
import fs from 'fs';

/**
 * POST /api/analyze-component
 * 
 * Analyze React component(s) from uploaded files or session
 * 
 * Request body (JSON):
 * - sessionId: string (required) - Session ID from file upload
 * - filePath: string (required) - Relative path to file to analyze
 * 
 * Response:
 * - 200: Success with component analysis
 * - 400: Bad request
 * - 404: File not found
 * - 500: Server error
 */
export async function POST(request: NextRequest) {
  try {
    console.log('\n🔬 [Component Analysis API] Started component analysis request');
    console.log('⏰ Timestamp:', new Date().toISOString());
    
    const body = await request.json();
    const { sessionId, filePath } = body;

    console.log('📋 Request body:', JSON.stringify(body, null, 2));

    if (!sessionId || !filePath) {
      console.error('❌ Missing required parameters');
      return NextResponse.json(
        { error: 'sessionId and filePath are required' },
        { status: 400 }
      );
    }

    // Construct the full path (in a real app, validate sessionId)
    const extractionPath = sessionId;
    const fullPath = path.join(extractionPath, filePath);

    console.log(`📂 Session path: ${extractionPath}`);
    console.log(`📄 File path: ${filePath}`);
    console.log(`🔗 Full path: ${fullPath}`);

    // Security check: ensure path is within extraction directory
    const normalizedPath = path.normalize(fullPath);
    const normalizedBase = path.normalize(extractionPath);
    
    if (!normalizedPath.startsWith(normalizedBase)) {
      console.error('❌ Path traversal attempt detected');
      return NextResponse.json(
        { error: 'Invalid file path' },
        { status: 403 }
      );
    }

    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      console.error(`❌ File not found: ${fullPath}`);
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    console.log('✅ File found, reading content...');

    // Read file content
    const sourceCode = readFileContent(fullPath);
    console.log(`📏 File size: ${sourceCode.length} characters`);

    // Analyze the file
    console.log('\n🔍 Analyzing React components...');
    const analysis = analyzeReactFile(sourceCode, filePath, {
      includeSourceCode: false,
      extractHooks: true,
    });

    console.log(`\n📊 Analysis Results:`);
    console.log(`  Components found: ${analysis.components.length}`);
    console.log(`  Imports: ${analysis.imports.length}`);
    console.log(`  Exports: ${analysis.exports.length}`);
    console.log(`  Errors: ${analysis.errors.length}`);

    // Log component details
    if (analysis.components.length > 0) {
      console.log('\n🧩 Component Details:');
      analysis.components.forEach((comp, idx) => {
        console.log(`  ${idx + 1}. ${comp.name} (${comp.componentType})`);
        console.log(`     Props: ${comp.props.length}`);
        console.log(`     Hooks: ${comp.hooks.length}`);
        console.log(`     Export: ${comp.exportType}`);
      });
    }

    // Return analysis results
    const responseData = {
      success: true,
      data: {
        filePath: analysis.filePath,
        components: analysis.components.map((component) => ({
          name: component.name,
          type: component.componentType,
          exportType: component.exportType,
          props: component.props,
          imports: component.imports.map((imp) => ({
            source: imp.source,
            specifiers: imp.specifiers.map((s) => s.local),
          })),
          hooks: component.hooks,
          jsxTree: component.jsxTree,
        })),
        imports: analysis.imports,
        exports: analysis.exports,
        errors: analysis.errors,
        statistics: {
          componentCount: analysis.components.length,
          totalProps: analysis.components.reduce(
            (sum, c) => sum + c.props.length,
            0
          ),
          totalHooks: analysis.components.reduce(
            (sum, c) => sum + c.hooks.length,
            0
          ),
        },
      },
    };

    console.log('\n✅ [Component Analysis API] Success!');
    console.log('📤 Response data:', JSON.stringify(responseData, null, 2));
    console.log('⏱️  Analysis complete\n');

    return NextResponse.json(responseData, { status: 200 });
  } catch (error) {
    console.error('\n❌ [Component Analysis API] Error:', error);

    return NextResponse.json(
      {
        error: 'Failed to analyze component',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/analyze-component
 * 
 * Returns information about the API endpoint
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/analyze-component',
    method: 'POST',
    description: 'Analyze React components from uploaded files',
    requestBody: {
      sessionId: 'Session ID from file upload (extraction path)',
      filePath: 'Relative path to file to analyze',
    },
    response: {
      success: 'boolean',
      data: {
        components: 'Array of analyzed components with props, hooks, JSX tree',
        imports: 'Array of import statements',
        exports: 'Array of exports',
        statistics: 'Component statistics',
      },
    },
    example: {
      request: {
        sessionId: '/tmp/designdiff-abc123',
        filePath: 'src/components/Button.tsx',
      },
    },
  });
}

