/**
 * Compare API - Unified Endpoint
 * 
 * POST /api/compare
 * 
 * Accepts React and Figma fingerprints, performs AI matching and diff analysis,
 * returns comprehensive structured results with summary and per-component details.
 */

import { NextRequest, NextResponse } from 'next/server';
import type { ComponentFingerprint } from '@/lib/renderer/fingerprint-types';
import type { DiffOptions } from '@/lib/diff/diff-types';
import type { MatchingOptions } from '@/lib/ai/similarity-types';
import { generateDiffReport } from '@/lib/diff/diff-engine';

interface CompareRequestBody {
  // Input fingerprints
  figmaComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  reactComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  
  // Options
  options?: DiffOptions & MatchingOptions;
}

interface PerComponentResult {
  // Component identification
  figmaName?: string;
  reactName?: string;
  
  // Classification
  classification: 'match' | 'partial_mismatch' | 'missing_in_code' | 'extra_in_code';
  confidence: number;
  severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
  
  // Scores (if matched)
  scores?: {
    semantic: number;
    visual: number;
    layout: number;
    text: number;
    overall: number;
  };
  
  // Differences
  differences: Array<{
    type: string;
    severity: string;
    description: string;
    expected?: string;
    actual?: string;
    suggestion?: string;
  }>;
  
  // Explanations
  summary: string;
  explanation: string[];
  recommendations: string[];
}

interface CompareResponse {
  success: boolean;
  
  // Summary counts
  summary: {
    totalFigmaComponents: number;
    totalReactComponents: number;
    matches: number;
    partialMismatches: number;
    missingInCode: number;
    extraInCode: number;
    overallScore: number;        // 0-100
    avgConfidence: number;        // 0-1
    matchRate: number;            // Percentage of Figma components matched
  };
  
  // Per-component results
  components: PerComponentResult[];
  
  // Critical issues
  criticalIssues: PerComponentResult[];
  
  // Prioritized recommendations
  recommendations: {
    critical: string[];
    high: string[];
    medium: string[];
    low: string[];
  };
  
  // Overall assessment
  overallSummary: string;
  
  // Metadata
  metadata: {
    duration: number;
    timestamp: string;
    version: string;
  };
}

/**
 * POST handler for compare endpoint
 */
export async function POST(request: NextRequest) {
  console.log('\n=== Compare API Request ===');
  console.log('Timestamp:', new Date().toISOString());
  
  const startTime = Date.now();
  
  try {
    const body = await request.json() as CompareRequestBody;
    
    console.log('[Compare] Figma components:', body.figmaComponents?.length || 0);
    console.log('[Compare] React components:', body.reactComponents?.length || 0);
    console.log('[Compare] Options:', body.options);
    
    // Validate input
    if (!body.figmaComponents || !Array.isArray(body.figmaComponents)) {
      console.error('[Compare] Invalid or missing figmaComponents');
      return NextResponse.json(
        {
          success: false,
          error: 'figmaComponents is required and must be an array',
        },
        { status: 400 }
      );
    }
    
    if (!body.reactComponents || !Array.isArray(body.reactComponents)) {
      console.error('[Compare] Invalid or missing reactComponents');
      return NextResponse.json(
        {
          success: false,
          error: 'reactComponents is required and must be an array',
        },
        { status: 400 }
      );
    }
    
    // Validate fingerprints
    console.log('[Compare] Validating fingerprints...');
    for (const comp of body.figmaComponents) {
      if (!comp.name || !comp.fingerprint) {
        console.error('[Compare] Invalid Figma component:', comp);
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
        console.error('[Compare] Invalid React component:', comp);
        return NextResponse.json(
          {
            success: false,
            error: 'All React components must have name and fingerprint',
          },
          { status: 400 }
        );
      }
    }
    
    console.log('[Compare] Validation passed. Generating diff report...');
    
    // Generate comprehensive diff report
    const diffReport = generateDiffReport(
      body.figmaComponents,
      body.reactComponents,
      body.options || {}
    );
    
    console.log('[Compare] Diff report generated');
    console.log('[Compare] Summary:', diffReport.summary);
    
    // Transform results into structured format
    console.log('[Compare] Transforming results...');
    
    const components: PerComponentResult[] = [];
    
    // Add matches
    for (const match of diffReport.results.matches) {
      components.push({
        figmaName: match.figmaComponent?.name,
        reactName: match.reactComponent?.name,
        classification: match.classification,
        confidence: match.confidence,
        severity: match.severity,
        scores: match.scores,
        differences: match.differences.map(d => ({
          type: d.type,
          severity: d.severity,
          description: d.description,
          expected: d.expected,
          actual: d.actual,
          suggestion: d.suggestion,
        })),
        summary: match.summary,
        explanation: match.explanation,
        recommendations: match.recommendations,
      });
    }
    
    // Add partial mismatches
    for (const partial of diffReport.results.partialMismatches) {
      components.push({
        figmaName: partial.figmaComponent?.name,
        reactName: partial.reactComponent?.name,
        classification: partial.classification,
        confidence: partial.confidence,
        severity: partial.severity,
        scores: partial.scores,
        differences: partial.differences.map(d => ({
          type: d.type,
          severity: d.severity,
          description: d.description,
          expected: d.expected,
          actual: d.actual,
          suggestion: d.suggestion,
        })),
        summary: partial.summary,
        explanation: partial.explanation,
        recommendations: partial.recommendations,
      });
    }
    
    // Add missing in code
    for (const missing of diffReport.results.missingInCode) {
      components.push({
        figmaName: missing.figmaComponent?.name,
        reactName: missing.reactComponent?.name,
        classification: missing.classification,
        confidence: missing.confidence,
        severity: missing.severity,
        scores: missing.scores,
        differences: missing.differences.map(d => ({
          type: d.type,
          severity: d.severity,
          description: d.description,
          expected: d.expected,
          actual: d.actual,
          suggestion: d.suggestion,
        })),
        summary: missing.summary,
        explanation: missing.explanation,
        recommendations: missing.recommendations,
      });
    }
    
    // Add extra in code
    for (const extra of diffReport.results.extraInCode) {
      components.push({
        figmaName: extra.figmaComponent?.name,
        reactName: extra.reactComponent?.name,
        classification: extra.classification,
        confidence: extra.confidence,
        severity: extra.severity,
        scores: extra.scores,
        differences: extra.differences.map(d => ({
          type: d.type,
          severity: d.severity,
          description: d.description,
          expected: d.expected,
          actual: d.actual,
          suggestion: d.suggestion,
        })),
        summary: extra.summary,
        explanation: extra.explanation,
        recommendations: extra.recommendations,
      });
    }
    
    // Calculate match rate
    const matchRate = diffReport.summary.totalFigmaComponents > 0
      ? (diffReport.summary.matches / diffReport.summary.totalFigmaComponents) * 100
      : 0;
    
    // Transform critical issues
    const criticalIssues: PerComponentResult[] = diffReport.criticalIssues.map(issue => ({
      figmaName: issue.figmaComponent?.name,
      reactName: issue.reactComponent?.name,
      classification: issue.classification,
      confidence: issue.confidence,
      severity: issue.severity,
      scores: issue.scores,
      differences: issue.differences.map(d => ({
        type: d.type,
        severity: d.severity,
        description: d.description,
        expected: d.expected,
        actual: d.actual,
        suggestion: d.suggestion,
      })),
      summary: issue.summary,
      explanation: issue.explanation,
      recommendations: issue.recommendations,
    }));
    
    const duration = Date.now() - startTime;
    
    console.log(`[Compare] Processing completed in ${duration}ms`);
    console.log(`[Compare] Overall score: ${diffReport.summary.overallScore.toFixed(1)}/100`);
    console.log(`[Compare] Match rate: ${matchRate.toFixed(1)}%`);
    console.log(`[Compare] Components processed: ${components.length}`);
    console.log(`[Compare] Critical issues: ${criticalIssues.length}`);
    
    // Build response
    const response: CompareResponse = {
      success: true,
      summary: {
        totalFigmaComponents: diffReport.summary.totalFigmaComponents,
        totalReactComponents: diffReport.summary.totalReactComponents,
        matches: diffReport.summary.matches,
        partialMismatches: diffReport.summary.partialMismatches,
        missingInCode: diffReport.summary.missingInCode,
        extraInCode: diffReport.summary.extraInCode,
        overallScore: diffReport.summary.overallScore,
        avgConfidence: diffReport.summary.avgConfidence,
        matchRate,
      },
      components,
      criticalIssues,
      recommendations: diffReport.prioritizedRecommendations,
      overallSummary: diffReport.overallSummary,
      metadata: {
        duration,
        timestamp: new Date().toISOString(),
        version: diffReport.version,
      },
    };
    
    console.log('[Compare] Success! Returning results.');
    console.log('=== Compare API Complete ===\n');
    
    return NextResponse.json(response);
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error('[Compare] Error:', error);
    console.error('[Compare] Stack:', error instanceof Error ? error.stack : 'No stack trace');
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        metadata: {
          duration,
          timestamp: new Date().toISOString(),
        },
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
    endpoint: '/api/compare',
    description: 'Unified endpoint for comparing Figma designs with React implementations',
    methods: ['POST'],
    request: {
      body: {
        figmaComponents: 'Array<{ name: string; fingerprint: ComponentFingerprint }>',
        reactComponents: 'Array<{ name: string; fingerprint: ComponentFingerprint }>',
        options: 'Optional DiffOptions & MatchingOptions',
      },
      example: {
        figmaComponents: [
          {
            name: 'Button',
            fingerprint: {
              componentName: 'Button',
              visual: '...',
              semantic: '...',
              hash: '...',
              vectorRepresentation: '...',
              timestamp: '...',
              version: '1.0.0',
            },
          },
        ],
        reactComponents: [
          {
            name: 'CustomButton',
            fingerprint: '...',
          },
        ],
        options: {
          matchThreshold: 0.8,
          partialThreshold: 0.5,
          minConfidence: 0.4,
          colorTolerance: 10,
          dimensionTolerance: 0.1,
          spacingTolerance: 5,
          includeMinorIssues: true,
          generateRecommendations: true,
        },
      },
    },
    response: {
      structure: {
        success: 'boolean',
        summary: {
          totalFigmaComponents: 'number',
          totalReactComponents: 'number',
          matches: 'number',
          partialMismatches: 'number',
          missingInCode: 'number',
          extraInCode: 'number',
          overallScore: 'number (0-100)',
          avgConfidence: 'number (0-1)',
          matchRate: 'number (percentage)',
        },
        components: 'Array<PerComponentResult>',
        criticalIssues: 'Array<PerComponentResult>',
        recommendations: {
          critical: 'string[]',
          high: 'string[]',
          medium: 'string[]',
          low: 'string[]',
        },
        overallSummary: 'string',
        metadata: {
          duration: 'number (ms)',
          timestamp: 'string (ISO)',
          version: 'string',
        },
      },
      perComponentResult: {
        figmaName: 'string (optional)',
        reactName: 'string (optional)',
        classification: '"match" | "partial_mismatch" | "missing_in_code" | "extra_in_code"',
        confidence: 'number (0-1)',
        severity: '"none" | "low" | "medium" | "high" | "critical"',
        scores: {
          semantic: 'number (0-1)',
          visual: 'number (0-1)',
          layout: 'number (0-1)',
          text: 'number (0-1)',
          overall: 'number (0-1)',
        },
        differences: [
          {
            type: 'string',
            severity: 'string',
            description: 'string',
            expected: 'string (optional)',
            actual: 'string (optional)',
            suggestion: 'string (optional)',
          },
        ],
        summary: 'string',
        explanation: 'string[]',
        recommendations: 'string[]',
      },
    },
    usage: {
      curl: `curl -X POST http://localhost:3000/api/compare \\
  -H "Content-Type: application/json" \\
  -d '{
    "figmaComponents": [...],
    "reactComponents": [...],
    "options": {}
  }'`,
      typescript: `const response = await fetch('/api/compare', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    figmaComponents: [...],
    reactComponents: [...],
    options: {}
  })
});

const result = await response.json();
console.log(\`Match rate: \${result.summary.matchRate}%\`);
console.log(\`Overall score: \${result.summary.overallScore}/100\`);`,
    },
    features: [
      'AI-powered component matching',
      'Comprehensive diff analysis',
      'Smart classification (match, partial, missing, extra)',
      'Confidence scoring for each result',
      'Detailed difference detection',
      'Plain language explanations',
      'Actionable recommendations',
      'Overall quality score (0-100)',
      'Critical issues highlighting',
    ],
  });
}

