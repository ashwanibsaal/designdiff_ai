import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeReactFile,
  analyzeDependencies,
  generateStubRegistry,
  generateErrorBoundary,
  readFileContent,
} from '@/lib/ast';
import fs from 'fs';
import path from 'path';

/**
 * POST /api/analyze-dependencies
 * 
 * Analyze dependencies and generate stubs for unresolved imports
 * 
 * Request body (JSON):
 * - sessionId: string (required) - Session ID from file upload
 * - filePaths?: string[] - Specific files to analyze (optional, analyzes all if not provided)
 * - generateStubs?: boolean - Generate stub code (default: true)
 * 
 * Response:
 * - 200: Success with dependency analysis and stubs
 * - 400: Bad request
 * - 404: Session not found
 * - 500: Server error
 */
export async function POST(request: NextRequest) {
  try {
    console.log('\n🔗 [Dependency Analysis API] Started dependency analysis request');
    console.log('⏰ Timestamp:', new Date().toISOString());
    
    const body = await request.json();
    const { sessionId, filePaths, generateStubs = true } = body;

    console.log('📋 Request body:', JSON.stringify(body, null, 2));

    if (!sessionId) {
      console.error('❌ Missing sessionId');
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      );
    }

    const extractionPath = sessionId;

    // Check if session exists
    if (!fs.existsSync(extractionPath)) {
      console.error(`❌ Session not found: ${extractionPath}`);
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    console.log(`📂 Session path: ${extractionPath}`);

    // Get all React files in session
    const allFiles: string[] = [];
    function walkDir(dir: string) {
      const files = fs.readdirSync(dir);
      files.forEach((file) => {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
          walkDir(fullPath);
        } else if (/\.(tsx?|jsx?)$/.test(file)) {
          allFiles.push(path.relative(extractionPath, fullPath));
        }
      });
    }
    walkDir(extractionPath);

    console.log(`📄 Found ${allFiles.length} React files`);

    // Filter to requested files if specified
    const targetFiles = filePaths && filePaths.length > 0 ? filePaths : allFiles;

    console.log(`🎯 Analyzing ${targetFiles.length} file(s)`);

    // Analyze each file
    const components = [];
    for (const relativePath of targetFiles) {
      const fullPath = path.join(extractionPath, relativePath);
      
      if (!fs.existsSync(fullPath)) {
        console.warn(`⚠️  File not found: ${relativePath}`);
        continue;
      }

      console.log(`\n📄 Analyzing: ${relativePath}`);
      
      try {
        const sourceCode = readFileContent(fullPath);
        const analysis = analyzeReactFile(sourceCode, relativePath);
        
        console.log(`  ✅ Found ${analysis.components.length} component(s)`);
        components.push(...analysis.components);
      } catch (error) {
        console.error(`  ❌ Error analyzing ${relativePath}:`, error);
      }
    }

    console.log(`\n📊 Total components analyzed: ${components.length}`);

    // Analyze dependencies
    const dependencyAnalysis = analyzeDependencies(components, allFiles);

    // Generate stubs if requested
    let stubRegistryCode = '';
    let errorBoundaryCode = '';
    
    if (generateStubs && dependencyAnalysis.stubs.length > 0) {
      console.log('\n🔧 Generating stub registry...');
      stubRegistryCode = generateStubRegistry(dependencyAnalysis.stubs);
      errorBoundaryCode = generateErrorBoundary();
      console.log('✅ Stub registry generated');
    }

    // Prepare response
    const responseData = {
      success: true,
      data: {
        summary: {
          totalComponents: components.length,
          resolvedImports: dependencyAnalysis.resolved.length,
          unresolvedImports: dependencyAnalysis.unresolved.length,
          stubsGenerated: dependencyAnalysis.stubs.length,
          externalPackages: dependencyAnalysis.externalPackages.length,
        },
        resolved: dependencyAnalysis.resolved,
        unresolved: dependencyAnalysis.unresolved,
        stubs: dependencyAnalysis.stubs.map((stub) => ({
          name: stub.name,
          source: stub.source,
          usedInComponents: stub.usedInComponents,
          isResolved: stub.isResolved,
        })),
        externalPackages: dependencyAnalysis.externalPackages,
        stubRegistryCode: generateStubs ? stubRegistryCode : undefined,
        errorBoundaryCode: generateStubs ? errorBoundaryCode : undefined,
      },
    };

    console.log('\n✅ [Dependency Analysis API] Success!');
    console.log('📤 Response summary:', JSON.stringify(responseData.data.summary, null, 2));
    console.log('⏱️  Analysis complete\n');

    return NextResponse.json(responseData, { status: 200 });
  } catch (error) {
    console.error('\n❌ [Dependency Analysis API] Error:', error);

    return NextResponse.json(
      {
        error: 'Failed to analyze dependencies',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/analyze-dependencies
 * 
 * Returns information about the API endpoint
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/analyze-dependencies',
    method: 'POST',
    description: 'Analyze dependencies and generate stubs for unresolved imports',
    requestBody: {
      sessionId: 'Session ID from file upload (required)',
      filePaths: 'Array of file paths to analyze (optional)',
      generateStubs: 'Generate stub code (default: true)',
    },
    response: {
      success: 'boolean',
      data: {
        summary: 'Analysis summary',
        resolved: 'Resolved imports',
        unresolved: 'Unresolved imports',
        stubs: 'Generated stubs',
        externalPackages: 'External npm packages',
        stubRegistryCode: 'Generated stub registry code',
        errorBoundaryCode: 'Error boundary component code',
      },
    },
    example: {
      request: {
        sessionId: '/tmp/designdiff-abc123',
        generateStubs: true,
      },
    },
  });
}

