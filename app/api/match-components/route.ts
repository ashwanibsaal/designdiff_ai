/**
 * Component Matching API
 * 
 * POST /api/match-components
 * 
 * Compares Figma and React component fingerprints using AI-based similarity matching.
 */

import { NextRequest, NextResponse } from 'next/server';
import type { ComponentFingerprint } from '@/lib/renderer/fingerprint-types';
import type { MatchingOptions, MatchingResult, MatchResult } from '@/lib/ai/similarity-types';
import { findMatches, findBestMatch, compareComponents } from '@/lib/ai/similarity-matcher';

interface MatchRequestBody {
  mode: 'findMatches' | 'findBestMatch' | 'compareTwo';
  
  // For findMatches mode
  figmaComponents?: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  reactComponents?: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  
  // For findBestMatch mode
  component?: { name: string; fingerprint: ComponentFingerprint };
  candidates?: Array<{ name: string; fingerprint: ComponentFingerprint }>;
  
  // For compareTwo mode
  figmaComponent?: { name: string; fingerprint: ComponentFingerprint };
  reactComponent?: { name: string; fingerprint: ComponentFingerprint };
  
  // Common options
  options?: MatchingOptions;
}

/**
 * POST handler for component matching
 */
export async function POST(request: NextRequest) {
  console.log('\n=== Component Matching API Request ===');
  console.log('Timestamp:', new Date().toISOString());
  
  try {
    const body = await request.json() as MatchRequestBody;
    console.log('Mode:', body.mode);
    console.log('Options:', body.options);
    
    // Validate mode
    if (!body.mode || !['findMatches', 'findBestMatch', 'compareTwo'].includes(body.mode)) {
      console.error('Invalid mode:', body.mode);
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid mode. Must be one of: findMatches, findBestMatch, compareTwo',
        },
        { status: 400 }
      );
    }
    
    // Handle different modes
    if (body.mode === 'findMatches') {
      console.log('[findMatches] Processing bulk matching...');
      
      // Validate input
      if (!body.figmaComponents || !body.reactComponents) {
        console.error('Missing required fields');
        return NextResponse.json(
          {
            success: false,
            error: 'figmaComponents and reactComponents are required for findMatches mode',
          },
          { status: 400 }
        );
      }
      
      console.log(`[findMatches] Figma components: ${body.figmaComponents.length}`);
      console.log(`[findMatches] React components: ${body.reactComponents.length}`);
      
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
      
      // Perform matching
      const startTime = Date.now();
      const result: MatchingResult = findMatches(
        body.figmaComponents,
        body.reactComponents,
        body.options
      );
      const duration = Date.now() - startTime;
      
      console.log(`[findMatches] Matching completed in ${duration}ms`);
      console.log(`[findMatches] Found ${result.matches.length} matches`);
      console.log(`[findMatches] Average confidence: ${result.summary.avgConfidence.toFixed(3)}`);
      
      return NextResponse.json({
        success: true,
        mode: 'findMatches',
        result,
        metadata: {
          duration,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    if (body.mode === 'findBestMatch') {
      console.log('[findBestMatch] Finding best match for single component...');
      
      // Validate input
      if (!body.component || !body.candidates) {
        console.error('Missing required fields');
        return NextResponse.json(
          {
            success: false,
            error: 'component and candidates are required for findBestMatch mode',
          },
          { status: 400 }
        );
      }
      
      console.log(`[findBestMatch] Component: ${body.component.name}`);
      console.log(`[findBestMatch] Candidates: ${body.candidates.length}`);
      
      // Validate fingerprints
      if (!body.component.name || !body.component.fingerprint) {
        return NextResponse.json(
          {
            success: false,
            error: 'Component must have name and fingerprint',
          },
          { status: 400 }
        );
      }
      
      for (const comp of body.candidates) {
        if (!comp.name || !comp.fingerprint) {
          console.error('Invalid candidate:', comp);
          return NextResponse.json(
            {
              success: false,
              error: 'All candidates must have name and fingerprint',
            },
            { status: 400 }
          );
        }
      }
      
      // Find best match
      const startTime = Date.now();
      const result: MatchResult | null = findBestMatch(
        body.component,
        body.candidates,
        body.options
      );
      const duration = Date.now() - startTime;
      
      console.log(`[findBestMatch] Matching completed in ${duration}ms`);
      if (result) {
        console.log(`[findBestMatch] Best match: ${result.reactComponent.name}`);
        console.log(`[findBestMatch] Confidence: ${result.confidence.toFixed(3)}`);
      } else {
        console.log('[findBestMatch] No match found above minimum confidence');
      }
      
      return NextResponse.json({
        success: true,
        mode: 'findBestMatch',
        result,
        metadata: {
          duration,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    if (body.mode === 'compareTwo') {
      console.log('[compareTwo] Comparing two specific components...');
      
      // Validate input
      if (!body.figmaComponent || !body.reactComponent) {
        console.error('Missing required fields');
        return NextResponse.json(
          {
            success: false,
            error: 'figmaComponent and reactComponent are required for compareTwo mode',
          },
          { status: 400 }
        );
      }
      
      console.log(`[compareTwo] Figma: ${body.figmaComponent.name}`);
      console.log(`[compareTwo] React: ${body.reactComponent.name}`);
      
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
      const result: MatchResult = compareComponents(
        body.figmaComponent,
        body.reactComponent,
        body.options
      );
      const duration = Date.now() - startTime;
      
      console.log(`[compareTwo] Comparison completed in ${duration}ms`);
      console.log(`[compareTwo] Overall score: ${result.scores.overall.toFixed(3)}`);
      console.log(`[compareTwo] Confidence: ${result.confidence.toFixed(3)}`);
      
      return NextResponse.json({
        success: true,
        mode: 'compareTwo',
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
    console.error('Error in component matching:', error);
    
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
    endpoint: '/api/match-components',
    description: 'AI-based component similarity matching',
    methods: ['POST'],
    modes: {
      findMatches: {
        description: 'Find best matches between Figma and React components',
        required: ['figmaComponents', 'reactComponents'],
        optional: ['options'],
        example: {
          mode: 'findMatches',
          figmaComponents: [
            { name: 'Button', fingerprint: '...' },
          ],
          reactComponents: [
            { name: 'CustomButton', fingerprint: '...' },
          ],
          options: {
            minConfidence: 0.5,
            topN: 10,
            weights: {
              semantic: 0.3,
              visual: 0.3,
              layout: 0.2,
              text: 0.2,
            },
          },
        },
      },
      findBestMatch: {
        description: 'Find the best match for a single component',
        required: ['component', 'candidates'],
        optional: ['options'],
        example: {
          mode: 'findBestMatch',
          component: { name: 'Button', fingerprint: '...' },
          candidates: [
            { name: 'CustomButton', fingerprint: '...' },
            { name: 'SubmitButton', fingerprint: '...' },
          ],
          options: { minConfidence: 0.6 },
        },
      },
      compareTwo: {
        description: 'Compare two specific components',
        required: ['figmaComponent', 'reactComponent'],
        optional: ['options'],
        example: {
          mode: 'compareTwo',
          figmaComponent: { name: 'Button', fingerprint: '...' },
          reactComponent: { name: 'CustomButton', fingerprint: '...' },
          options: {
            weights: {
              semantic: 0.4,
              visual: 0.4,
              layout: 0.1,
              text: 0.1,
            },
          },
        },
      },
    },
    options: {
      minConfidence: 'Minimum confidence threshold (0-1, default: 0.5)',
      topN: 'Maximum number of matches to return (default: 10)',
      weights: 'Custom weights for similarity dimensions',
      useAIEmbeddings: 'Use AI embeddings for matching (default: true)',
    },
  });
}

