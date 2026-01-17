/**
 * Figma Ingestion API
 * POST /api/figma-ingest - Fetch and analyze Figma design files
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getFigmaFile,
  parseFigmaFileKey,
  FigmaAPIError,
  extractFigmaFeatures,
  filterMeaningfulNodes,
  generateFigmaFingerprints,
} from '@/lib/figma';
import type { FigmaExtractionResult } from '@/lib/figma/figma-types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST - Ingest Figma file
 */
export async function POST(request: NextRequest) {
  console.log('\n📥 [Figma Ingest API] Received ingestion request');
  console.log('⏰ Timestamp:', new Date().toISOString());
  
  try {
    const body = await request.json();
    console.log('📦 Request body:', JSON.stringify(body, null, 2));
    
    const { figmaUrl, generateFingerprints: shouldGenerateFingerprints = true } = body;
    
    // Validate inputs
    if (!figmaUrl) {
      console.error('❌ Missing figmaUrl');
      return NextResponse.json(
        { success: false, error: 'figmaUrl is required' },
        { status: 400 }
      );
    }
    
    // Get access token from environment only (security)
    const token = process.env.FIGMA_API_TOKEN;
    if (!token) {
      console.error('❌ Missing Figma access token in environment');
      return NextResponse.json(
        { success: false, error: 'Figma access token not configured. Please set FIGMA_API_TOKEN environment variable.' },
        { status: 500 }
      );
    }
    
    console.log('✅ Inputs validated');
    
    // Parse Figma URL
    console.log('\n🔍 Parsing Figma URL/key...');
    let fileKey: string;
    try {
      fileKey = parseFigmaFileKey(figmaUrl);
      console.log('✅ File key extracted:', fileKey);
    } catch (error) {
      console.error('❌ Invalid Figma URL:', error);
      return NextResponse.json(
        { success: false, error: 'Invalid Figma URL. Please provide a valid Figma file URL or file key.' },
        { status: 400 }
      );
    }
    
    // Fetch Figma file using production-safe client
    // This includes: caching, rate limiting, retry logic, request serialization
    console.log('\n📥 Fetching Figma file (with caching and rate limiting)...');
    const figmaFile = await getFigmaFile(fileKey);
    
    console.log('✅ Figma file fetched successfully');
    
    // Extract features
    console.log('\n🔍 Extracting features from nodes...');
    const allFeatures = extractFigmaFeatures(figmaFile.document);
    
    // Filter meaningful nodes
    const meaningfulNodes = filterMeaningfulNodes(allFeatures);
    
    console.log(`✅ Extracted ${meaningfulNodes.length} meaningful nodes`);
    
    // Prepare file info
    const fileInfo = {
      fileKey,
      fileName: figmaFile.name,
      lastModified: figmaFile.lastModified,
      version: figmaFile.version,
      thumbnailUrl: figmaFile.thumbnailUrl,
    };
    
    // Prepare extraction result
    const extractionResult: FigmaExtractionResult = {
      fileInfo,
      nodes: meaningfulNodes,
      totalNodes: allFeatures.length,
      processedNodes: meaningfulNodes.length,
      skippedNodes: allFeatures.length - meaningfulNodes.length,
    };
    
    // Generate fingerprints if requested
    let fingerprints = undefined;
    if (shouldGenerateFingerprints) {
      console.log('\n🔍 Generating fingerprints...');
      fingerprints = generateFigmaFingerprints(meaningfulNodes);
      console.log(`✅ Generated ${fingerprints.length} fingerprints`);
    }
    
    // Prepare summary
    const summary = {
      fileName: figmaFile.name,
      fileKey,
      lastModified: figmaFile.lastModified,
      totalNodes: allFeatures.length,
      meaningfulNodes: meaningfulNodes.length,
      skippedNodes: allFeatures.length - meaningfulNodes.length,
      nodeTypeBreakdown: {
        frames: meaningfulNodes.filter(n => n.type === 'FRAME').length,
        text: meaningfulNodes.filter(n => n.type === 'TEXT').length,
        components: meaningfulNodes.filter(n => n.type === 'COMPONENT').length,
        instances: meaningfulNodes.filter(n => n.type === 'INSTANCE').length,
        shapes: meaningfulNodes.filter(n => ['RECTANGLE', 'ELLIPSE', 'VECTOR'].includes(n.type)).length,
      },
      uniqueColors: new Set(
        meaningfulNodes.flatMap(n => [
          ...n.colors.backgrounds,
          ...n.colors.texts,
          ...n.colors.borders,
        ])
      ).size,
      fingerprintsGenerated: shouldGenerateFingerprints,
    };
    
    console.log('\n✅ [Figma Ingest API] Ingestion complete');
    console.log('📊 Summary:', JSON.stringify(summary, null, 2));
    
    const response = {
      success: true,
      data: {
        extractionResult,
        fingerprints,
        summary,
      },
    };
    
    console.log('📤 Response prepared');
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('\n❌ [Figma Ingest API] Error:', error);
    console.error('Stack:', error instanceof Error ? error.stack : 'N/A');
    
    // Handle Figma API errors with proper status codes and retry info
    if (error instanceof FigmaAPIError) {
      console.error(`❌ Figma API Error ${error.status}: ${error.message}`);
      
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          retryAfter: error.retryAfter,
        },
        { status: error.status || 500 }
      );
    }
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error during Figma ingestion',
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
    endpoint: '/api/figma-ingest',
    method: 'POST',
    description: 'Ingest Figma design files and generate fingerprints',
    features: [
      'Fetch Figma file data via REST API',
      'Extract visual features (colors, typography, layout)',
      'Filter meaningful design nodes',
      'Generate component fingerprints',
      'Ignore node names and tree depth',
      'Focus on UI components, not individual shapes',
    ],
    requestBody: {
      figmaUrl: 'string (required) - Figma file URL or file key',
      generateFingerprints: 'boolean (optional, default: true) - Generate fingerprints',
    },
    response: {
      success: 'boolean',
      data: {
        extractionResult: {
          fileInfo: {
            fileKey: 'string',
            fileName: 'string',
            lastModified: 'string',
            version: 'string',
          },
          nodes: 'FigmaNodeFeatures[]',
          totalNodes: 'number',
          processedNodes: 'number',
          skippedNodes: 'number',
        },
        fingerprints: 'ComponentFingerprint[] (if generateFingerprints=true)',
        summary: {
          fileName: 'string',
          totalNodes: 'number',
          meaningfulNodes: 'number',
          nodeTypeBreakdown: 'object',
          uniqueColors: 'number',
        },
      },
    },
    examples: [
      {
        description: 'Ingest Figma file with URL',
        request: {
          figmaUrl: 'https://www.figma.com/file/ABC123/My-Design',
          generateFingerprints: true,
        },
      },
      {
        description: 'Extract features only (no fingerprints)',
        request: {
          figmaUrl: 'https://www.figma.com/file/ABC123/My-Design',
          generateFingerprints: false,
        },
      },
    ],
    notes: [
      'You need a Figma Personal Access Token',
      'Get your token from: https://www.figma.com/settings',
      'Set FIGMA_API_TOKEN environment variable (required)',
      'Token is used server-side only for security',
      'File must be accessible with your token (check permissions)',
    ],
  });
}

