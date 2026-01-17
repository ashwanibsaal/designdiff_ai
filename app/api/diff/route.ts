/**
 * Diff API Endpoint
 * 
 * POST /api/diff
 * 
 * Compares Figma and React components, classifies results, and generates a comprehensive report
 */

import { NextRequest, NextResponse } from 'next/server';
import type { ComponentFingerprint } from '@/lib/renderer/fingerprint-types';
import type { DiffOptions, DiffReport, ComponentDiff } from '@/lib/diff/diff-types';
import { generateDiffReport, compareComponents } from '@/lib/diff/diff-engine';

interface DiffRequestBody {
  mode: 'full_report' | 'compare_two';
  
  // For full_report mode
  figmaComponents?: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  reactComponents?: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  
  // For compare_two mode
  figmaComponent?: { name: string; fingerprint: ComponentFingerprint };
  reactComponent?: { name: string; fingerprint: ComponentFingerprint };
  
  // Options
  options?: DiffOptions;
}

/**
 * POST handler for diff generation
 */
export async function POST(request: NextRequest) {
  console.log('\n=== Diff API Request ===');
  console.log('Timestamp:', new Date().toISOString());
  
  try {
    const body = await request.json() as DiffRequestBody;
    console.log('Mode:', body.mode);
    console.log('Options:', body.options);
    
    // Validate mode
    if (!body.mode || !['full_report', 'compare_two'].includes(body.mode)) {
      console.error('Invalid mode:', body.mode);
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid mode. Must be one of: full_report, compare_two',
        },
        { status: 400 }
      );
    }
    
    // Handle full_report mode
    if (body.mode === 'full_report') {
      console.log('[full_report] Generating comprehensive diff report...');
      
      // Validate input
      if (!body.figmaComponents || !body.reactComponents) {
        console.error('Missing required fields');
        return NextResponse.json(
          {
            success: false,
            error: 'figmaComponents and reactComponents are required for full_report mode',
          },
          { status: 400 }
        );
      }
      
      console.log(`[full_report] Figma components: ${body.figmaComponents.length}`);
      console.log(`[full_report] React components: ${body.reactComponents.length}`);
      
      // Validate fingerprints
      for (const comp of body.figmaComponents) {
        if (!comp.name || !comp.fingerprint) {
          console.error('Invalid Figma component:', comp);
          return NextResponse.json(
            {
              success: false,
              error: 'All Figma components must have name and fingerprint',
            },
            { status: 400 }
          );
        }
      }
      
      for (const comp of body.reactComponents) {
        if (!comp.name || !comp.fingerprint) {
          console.error('Invalid React component:', comp);
          return NextResponse.json(
            {
              success: false,
              error: 'All React components must have name and fingerprint',
            },
            { status: 400 }
          );
        }
      }
      
      // Generate diff report
      const startTime = Date.now();
      const report: DiffReport = generateDiffReport(
        body.figmaComponents,
        body.reactComponents,
        body.options
      );
      const duration = Date.now() - startTime;
      
      console.log(`[full_report] Report generated in ${duration}ms`);
      console.log(`[full_report] Summary:`, report.summary);
      console.log(`[full_report] Overall score: ${report.summary.overallScore.toFixed(1)}/100`);
      console.log(`[full_report] Critical issues: ${report.criticalIssues.length}`);
      
      return NextResponse.json({
        success: true,
        mode: 'full_report',
        report,
        metadata: {
          duration,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    // Handle compare_two mode
    if (body.mode === 'compare_two') {
      console.log('[compare_two] Comparing two specific components...');
      
      // Validate input
      if (!body.figmaComponent || !body.reactComponent) {
        console.error('Missing required fields');
        return NextResponse.json(
          {
            success: false,
            error: 'figmaComponent and reactComponent are required for compare_two mode',
          },
          { status: 400 }
        );
      }
      
      console.log(`[compare_two] Figma: ${body.figmaComponent.name}`);
      console.log(`[compare_two] React: ${body.reactComponent.name}`);
      
      // Validate fingerprints
      if (!body.figmaComponent.name || !body.figmaComponent.fingerprint) {
        return NextResponse.json(
          {
            success: false,
            error: 'Figma component must have name and fingerprint',
          },
          { status: 400 }
        );
      }
      
      if (!body.reactComponent.name || !body.reactComponent.fingerprint) {
        return NextResponse.json(
          {
            success: false,
            error: 'React component must have name and fingerprint',
          },
          { status: 400 }
        );
      }
      
      // Compare components
      const startTime = Date.now();
      const result: ComponentDiff = compareComponents(
        body.figmaComponent,
        body.reactComponent,
        body.options
      );
      const duration = Date.now() - startTime;
      
      console.log(`[compare_two] Comparison completed in ${duration}ms`);
      console.log(`[compare_two] Classification: ${result.classification}`);
      console.log(`[compare_two] Confidence: ${result.confidence.toFixed(3)}`);
      console.log(`[compare_two] Severity: ${result.severity}`);
      console.log(`[compare_two] Differences: ${result.differences.length}`);
      
      return NextResponse.json({
        success: true,
        mode: 'compare_two',
        result,
        metadata: {
          duration,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    // Should never reach here
    return NextResponse.json(
      {
        success: false,
        error: 'Invalid mode',
      },
      { status: 400 }
    );
    
  } catch (error) {
    console.error('Error in diff generation:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

/**
 * GET handler for API documentation
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/diff',
    description: 'Compare Figma designs with React implementations',
    methods: ['POST'],
    modes: {
      full_report: {
        description: 'Generate comprehensive diff report for all components',
        required: ['figmaComponents', 'reactComponents'],
        optional: ['options'],
        response: {
          summary: 'Statistics about matches, mismatches, missing, and extra components',
          results: 'Categorized diff results',
          overallSummary: 'Plain language summary',
          criticalIssues: 'High-severity issues requiring attention',
          prioritizedRecommendations: 'Action items grouped by priority',
        },
        example: {
          mode: 'full_report',
          figmaComponents: [
            { name: 'Button', fingerprint: '...' },
          ],
          reactComponents: [
            { name: 'CustomButton', fingerprint: '...' },
          ],
          options: {
            matchThreshold: 0.8,
            partialThreshold: 0.5,
            minConfidence: 0.4,
            includeMinorIssues: true,
            generateRecommendations: true,
          },
        },
      },
      compare_two: {
        description: 'Compare two specific components',
        required: ['figmaComponent', 'reactComponent'],
        optional: ['options'],
        response: {
          classification: 'match | partial_mismatch | missing_in_code | extra_in_code',
          confidence: 'Confidence score (0-1)',
          severity: 'Overall severity (none | low | medium | high | critical)',
          differences: 'Array of detected differences with descriptions',
          summary: 'Plain language summary',
          explanation: 'Detailed explanations',
          recommendations: 'Action items to fix differences',
        },
        example: {
          mode: 'compare_two',
          figmaComponent: { name: 'Button', fingerprint: '...' },
          reactComponent: { name: 'CustomButton', fingerprint: '...' },
          options: {
            colorTolerance: 10,
            dimensionTolerance: 0.1,
            spacingTolerance: 5,
          },
        },
      },
    },
    options: {
      matchThreshold: 'Score threshold for "match" classification (default: 0.8)',
      partialThreshold: 'Score threshold for "partial_mismatch" (default: 0.5)',
      minConfidence: 'Minimum confidence to consider a match (default: 0.4)',
      colorTolerance: 'RGB difference tolerance (default: 10)',
      dimensionTolerance: 'Percentage difference tolerance (default: 0.1 = 10%)',
      spacingTolerance: 'Pixel difference tolerance (default: 5)',
      includeMinorIssues: 'Include low severity issues (default: true)',
      generateRecommendations: 'Generate fix suggestions (default: true)',
      verboseExplanations: 'Include very detailed explanations (default: false)',
    },
    classifications: {
      match: 'High similarity - implementation matches design',
      partial_mismatch: 'Medium similarity - some differences exist',
      missing_in_code: 'Figma component has no corresponding React component',
      extra_in_code: 'React component has no corresponding Figma component',
    },
  });
}

