import { NextRequest, NextResponse } from 'next/server';
import { analyzeReactComponent, inferProps, inferSimpleProps } from '@/lib/ast';

/**
 * POST /api/infer-props
 * 
 * Infer mock props for a React component from source code
 * 
 * Request body (JSON):
 * - sourceCode: string (required) - React component source code
 * - includeOptionalProps?: boolean - Include optional props in output
 * - useRealisticValues?: boolean - Use realistic mock data
 * - simple?: boolean - Return simple props object without metadata
 * - seed?: number - Seed for deterministic random values
 * 
 * Response:
 * - 200: Success with inferred props
 * - 400: Bad request (no source code, invalid component)
 * - 500: Server error
 */
export async function POST(request: NextRequest) {
  try {
    console.log('\n🎲 [Prop Inference API] Started prop inference request');
    console.log('⏰ Timestamp:', new Date().toISOString());
    
    const body = await request.json();
    const {
      sourceCode,
      includeOptionalProps = false,
      useRealisticValues = true,
      simple = false,
      seed,
    } = body;

    console.log('📋 Request options:', {
      includeOptionalProps,
      useRealisticValues,
      simple,
      seed,
      sourceCodeLength: sourceCode?.length || 0,
    });

    if (!sourceCode) {
      console.error('❌ No source code provided');
      return NextResponse.json(
        { error: 'sourceCode is required' },
        { status: 400 }
      );
    }

    // Analyze the component
    console.log('\n🔍 Analyzing component...');
    const analysis = analyzeReactComponent(sourceCode);

    if (!analysis) {
      console.error('❌ No React component found');
      return NextResponse.json(
        { error: 'No React component found in source code' },
        { status: 400 }
      );
    }

    console.log(`✅ Found component: ${analysis.name}`);
    console.log(`📝 Props detected: ${analysis.props.length}`);

    const options = {
      includeOptionalProps,
      useRealisticValues,
      seed,
    };

    // Generate props based on mode
    console.log(`\n🎯 Generating mock props (${simple ? 'simple' : 'full'} mode)...`);
    
    if (simple) {
      // Simple mode: just return props object
      const props = inferSimpleProps(analysis, options);

      console.log('✅ Generated props:', JSON.stringify(props, null, 2));

      const responseData = {
        success: true,
        data: {
          componentName: analysis.name,
          props,
        },
      };

      console.log('\n✅ [Prop Inference API] Success (simple mode)!');
      console.log('📤 Response:', JSON.stringify(responseData, null, 2));
      console.log('⏱️  Inference complete\n');

      return NextResponse.json(responseData, { status: 200 });
    } else {
      // Full mode: return with metadata
      const result = inferProps(analysis, options);

      console.log(`✅ Generated ${Object.keys(result.props).length} props`);
      if (result.warnings.length > 0) {
        console.warn('⚠️  Warnings:', result.warnings);
      }
      if (result.missingRequired.length > 0) {
        console.warn('⚠️  Missing required:', result.missingRequired);
      }

      const responseData = {
        success: true,
        data: {
          componentName: analysis.name,
          componentType: analysis.componentType,
          props: result.props,
          missingRequired: result.missingRequired,
          warnings: result.warnings,
          propCount: Object.keys(result.props).length,
        },
      };

      console.log('\n✅ [Prop Inference API] Success (full mode)!');
      console.log('📤 Response:', JSON.stringify(responseData, null, 2));
      console.log('⏱️  Inference complete\n');

      return NextResponse.json(responseData, { status: 200 });
    }
  } catch (error) {
    console.error('\n❌ [Prop Inference API] Error:', error);

    return NextResponse.json(
      {
        error: 'Failed to infer props',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/infer-props
 * 
 * Returns information about the API endpoint
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/infer-props',
    method: 'POST',
    description: 'Infer and generate mock props for React components',
    requestBody: {
      sourceCode: 'React component source code (required)',
      includeOptionalProps: 'Include optional props (default: false)',
      useRealisticValues: 'Use realistic mock data (default: true)',
      simple: 'Return simple props object (default: false)',
      seed: 'Seed for deterministic random values (optional)',
    },
    response: {
      success: 'boolean',
      data: {
        componentName: 'Component name',
        props: 'Inferred props with metadata or simple object',
        missingRequired: 'Props that could not be inferred',
        warnings: 'Warnings during inference',
      },
    },
    example: {
      request: {
        sourceCode: `
          interface ButtonProps {
            label: string;
            onClick: () => void;
            disabled?: boolean;
          }
          export function Button({ label, onClick, disabled }: ButtonProps) {
            return <button onClick={onClick} disabled={disabled}>{label}</button>;
          }
        `,
        includeOptionalProps: true,
        useRealisticValues: true,
      },
      response: {
        componentName: 'Button',
        props: {
          label: { value: 'Button', type: 'string', confidence: 'high' },
          onClick: { value: '[Function]', type: 'Function', confidence: 'high' },
          disabled: { value: false, type: 'boolean', confidence: 'high' },
        },
      },
    },
  });
}

