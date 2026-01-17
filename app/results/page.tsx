'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useGlobalStore } from '@/lib/store/globalStore';

/**
 * Results Viewer UI
 * 
 * Displays side-by-side comparison of Figma and React components
 * with interactive filtering and detailed diff inspection
 */

interface ComparisonResult {
  figmaName?: string;
  reactName?: string;
  classification: 'match' | 'partial_mismatch' | 'missing_in_code' | 'extra_in_code';
  confidence: number;
  severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
  isUncertain?: boolean;
  uncertaintyReason?: string;
  scores?: {
    semantic: number;
    visual: number;
    layout: number;
    text: number;
    overall: number;
  };
  differences: Array<{
    type: string;
    severity: string;
    description: string;
    expected?: string;
    actual?: string;
    suggestion?: string;
  }>;
  summary: string;
  explanation: string[];
  aiReasoning?: string[];
  recommendations: string[];
}

interface ComparisonSummary {
  totalFigmaComponents: number;
  totalReactComponents: number;
  matches: number;
  partialMismatches: number;
  missingInCode: number;
  extraInCode: number;
  overallScore: number;
  avgConfidence: number;
  matchRate: number;
}

export default function ResultsPage() {
  // Get comparison results from Zustand store
  const { comparisonResults, clearComparisonResults } = useGlobalStore();
  
  const [results, setResults] = useState<{
    summary: ComparisonSummary;
    components: ComparisonResult[];
  } | null>(null);
  
  const [selectedComponent, setSelectedComponent] = useState<ComparisonResult | null>(null);
  const [showOnlyMismatches, setShowOnlyMismatches] = useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0);
  const [hideUncertain, setHideUncertain] = useState(false);
  
  // Filter components based on settings
  const filteredComponents = useMemo(() => {
    if (!results) return [];
    
    let filtered = results.components;
    
    // Filter by mismatches
    if (showOnlyMismatches) {
      filtered = filtered.filter(
        c => c.classification === 'partial_mismatch' || 
             c.classification === 'missing_in_code'
      );
    }
    
    // Filter by confidence threshold
    filtered = filtered.filter(c => c.confidence >= confidenceThreshold);
    
    // Filter out uncertain matches if requested
    if (hideUncertain) {
      filtered = filtered.filter(c => !c.isUncertain);
    }
    
    return filtered;
  }, [results, showOnlyMismatches, confidenceThreshold, hideUncertain]);
  
  // Count uncertain matches
  const uncertainCount = useMemo(() => {
    if (!results) return 0;
    return results.components.filter(c => c.isUncertain).length;
  }, [results]);
  
  // Get classification color
  const getClassificationColor = (classification: string) => {
    switch (classification) {
      case 'match':
        return 'bg-green-100 border-green-500 text-green-800';
      case 'partial_mismatch':
        return 'bg-yellow-100 border-yellow-500 text-yellow-800';
      case 'missing_in_code':
        return 'bg-red-100 border-red-500 text-red-800';
      case 'extra_in_code':
        return 'bg-blue-100 border-blue-500 text-blue-800';
      default:
        return 'bg-gray-100 border-gray-500 text-gray-800';
    }
  };
  
  // Get classification icon
  const getClassificationIcon = (classification: string) => {
    switch (classification) {
      case 'match':
        return '✅';
      case 'partial_mismatch':
        return '⚠️';
      case 'missing_in_code':
        return '❌';
      case 'extra_in_code':
        return 'ℹ️';
      default:
        return '•';
    }
  };
  
  // Get severity badge color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-600 text-white';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'medium':
        return 'bg-yellow-500 text-white';
      case 'low':
        return 'bg-green-500 text-white';
      case 'none':
        return 'bg-gray-400 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };
  
  // Load real comparison results from Zustand store on mount
  useEffect(() => {
    if (comparisonResults) {
      try {
        // Transform API response to match our results format
        if (comparisonResults.success && comparisonResults.summary && comparisonResults.components) {
          setResults({
            summary: comparisonResults.summary,
            components: comparisonResults.components,
          });
          // Clear store after loading to prevent stale data
          clearComparisonResults();
        }
      } catch (error) {
        console.error('Failed to load comparison results:', error);
      }
    }
  }, [comparisonResults, clearComparisonResults]);
  
  // Load example data
  const loadExampleData = () => {
    const exampleData = {
      summary: {
        totalFigmaComponents: 5,
        totalReactComponents: 6,
        matches: 3,
        partialMismatches: 1,
        missingInCode: 1,
        extraInCode: 1,
        overallScore: 75.5,
        avgConfidence: 0.82,
        matchRate: 60,
      },
      components: [
        {
          figmaName: 'Primary Button',
          reactName: 'Button',
          classification: 'match' as const,
          confidence: 0.95,
          severity: 'none' as const,
          isUncertain: false,
          scores: {
            semantic: 0.92,
            visual: 0.95,
            layout: 0.88,
            text: 0.98,
            overall: 0.93,
          },
          differences: [],
          summary: '✅ Button successfully matches the design "Primary Button" with high accuracy.',
          explanation: [
            'This component implementation closely follows the design specifications.',
            'Visual appearance matches excellently.',
            'No significant differences detected.',
          ],
          aiReasoning: [
            '🤖 AI Classification Process:',
            '• Overall similarity score (93.0%) exceeded match threshold (80%)',
            '• High confidence (95.0%) indicates reliable match',
            '• Strong alignment in: semantic behavior, visual appearance, text content',
            '',
            '📊 Matching Analysis:',
            '• ✓ Both components are buttons (role match boost)',
            '• ✓ Similar aspect ratios',
            '• ✓ Identical text content',
          ],
          recommendations: ['✅ No changes needed - implementation matches design!'],
        },
        {
          figmaName: 'Text Input',
          reactName: 'Input',
          classification: 'partial_mismatch' as const,
          confidence: 0.68,
          severity: 'medium' as const,
          isUncertain: false,
          scores: {
            semantic: 0.85,
            visual: 0.65,
            layout: 0.70,
            text: 0.80,
            overall: 0.75,
          },
          differences: [
            {
              type: 'typography',
              severity: 'medium',
              description: 'Font size differs from design',
              expected: '16px',
              actual: '14px',
              suggestion: 'Adjust font size to match design (16px)',
            },
            {
              type: 'spacing',
              severity: 'low',
              description: 'Padding differs from design',
              expected: '12px',
              actual: '8px',
              suggestion: 'Adjust padding to match design (12px average)',
            },
          ],
          summary: '⚠️ Input partially matches the design "Text Input" but has some differences.',
          explanation: [
            'The implementation captures the general design intent but has notable differences.',
            'Visual styling needs attention - colors, typography, or borders differ from design.',
          ],
          aiReasoning: [
            '🤖 AI Classification Process:',
            '• Overall similarity score (75.0%) between partial (50%) and match (80%) thresholds',
            '• Medium confidence (68.0%) suggests components are related but have differences',
            '• Lower scores in: visual (65%), layout (70%)',
            '',
            '📊 Matching Analysis:',
            '• ✓ Both components are inputs (role match boost)',
            '• ≈ Similar text content (confidence boost)',
          ],
          recommendations: [
            '🔴 High Priority:',
            '  • Adjust font size to match design (16px)',
            '🟢 Low Priority:',
            '  • Adjust padding to match design (12px average)',
          ],
        },
        {
          figmaName: 'Icon Button',
          classification: 'missing_in_code' as const,
          confidence: 0.85,
          severity: 'high' as const,
          isUncertain: false,
          differences: [],
          summary: '❌ Design component "Icon Button" is missing or not properly implemented in the code.',
          explanation: [
            'The design includes a component "Icon Button" that is not implemented in the current codebase.',
            'This may be intentional if this feature is not yet developed, or it could be an oversight.',
          ],
          aiReasoning: [
            '🤖 AI Classification Process:',
            '• No React component candidates found for comparison',
            '• Classified as missing in code implementation',
          ],
          recommendations: [
            'Implement this component according to the design specifications.',
            'Review the design file for detailed component requirements.',
          ],
        },
        {
          reactName: 'Tooltip',
          classification: 'extra_in_code' as const,
          confidence: 0.90,
          severity: 'low' as const,
          isUncertain: false,
          differences: [],
          summary: 'ℹ️ Component "Tooltip" exists in code but has no corresponding design component.',
          explanation: [
            'The code includes a component "Tooltip" that has no matching design.',
            'This could be a custom implementation, utility component, or may need design documentation.',
          ],
          aiReasoning: [
            '🤖 AI Classification Process:',
            '• No corresponding Figma design component found',
            '• This React component may be a custom implementation or utility',
          ],
          recommendations: [
            'Consider creating design documentation for this component.',
            'Verify if this component is still needed or should be removed.',
          ],
        },
        {
          figmaName: 'Card',
          reactName: 'Card',
          classification: 'match' as const,
          confidence: 0.88,
          severity: 'low' as const,
          isUncertain: false,
          scores: {
            semantic: 0.90,
            visual: 0.88,
            layout: 0.85,
            text: 0.92,
            overall: 0.89,
          },
          differences: [
            {
              type: 'color',
              severity: 'low',
              description: 'Background color differs slightly',
              expected: '#FFFFFF',
              actual: '#F9F9F9',
              suggestion: 'Update background color to match design (#FFFFFF)',
            },
          ],
          summary: '✅ Card successfully matches the design with minor differences.',
          explanation: [
            'This component implementation closely follows the design specifications.',
            'Visual appearance matches well with one minor difference.',
          ],
          aiReasoning: [
            '🤖 AI Classification Process:',
            '• Overall similarity score (89.0%) exceeded match threshold (80%)',
            '• High confidence (88.0%) indicates reliable match',
            '• Strong alignment in: semantic behavior, visual appearance, text content',
          ],
          recommendations: [
            '🟢 Low Priority:',
            '  • Update background color to match design (#FFFFFF)',
          ],
        },
      ],
    };
    
    setResults(exampleData);
  };
  
  if (!results) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <h1 className="text-3xl font-bold mb-4">Design-Code Comparison Results</h1>
            <p className="text-gray-600 mb-8">
              No comparison results loaded. Upload your components to see the analysis.
            </p>
            <button
              onClick={loadExampleData}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Load Example Data
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <h1 className="text-3xl font-bold mb-4">Comparison Results</h1>
          
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="text-2xl font-bold text-green-700">{results.summary.matches}</div>
              <div className="text-sm text-green-600">Matches</div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <div className="text-2xl font-bold text-yellow-700">{results.summary.partialMismatches}</div>
              <div className="text-sm text-yellow-600">Partial Mismatches</div>
            </div>
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <div className="text-2xl font-bold text-red-700">{results.summary.missingInCode}</div>
              <div className="text-sm text-red-600">Missing in Code</div>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="text-2xl font-bold text-blue-700">{results.summary.extraInCode}</div>
              <div className="text-sm text-blue-600">Extra in Code</div>
            </div>
          </div>
          
          {/* Overall Score */}
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm opacity-90 mb-1">Overall Implementation Quality</div>
                <div className="text-4xl font-bold">{results.summary.overallScore.toFixed(1)}/100</div>
              </div>
              <div className="text-right">
                <div className="text-sm opacity-90 mb-1">Match Rate</div>
                <div className="text-3xl font-bold">{results.summary.matchRate.toFixed(1)}%</div>
              </div>
              <div className="text-right">
                <div className="text-sm opacity-90 mb-1">Avg Confidence</div>
                <div className="text-3xl font-bold">{(results.summary.avgConfidence * 100).toFixed(0)}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="bg-white border-b border-gray-200 sticky top-32 z-10">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Show only mismatches toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showOnlyMismatches}
                onChange={(e) => setShowOnlyMismatches(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Show only mismatches</span>
            </label>
            
            {/* Hide uncertain toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hideUncertain}
                onChange={(e) => setHideUncertain(e.target.checked)}
                className="w-4 h-4 text-orange-600 rounded focus:ring-2 focus:ring-orange-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Hide uncertain matches
                {uncertainCount > 0 && (
                  <span className="ml-1 text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                    {uncertainCount}
                  </span>
                )}
              </span>
            </label>
            
            {/* Confidence threshold slider */}
            <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-md">
              <span className="text-sm font-medium text-gray-700">Min Confidence:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={confidenceThreshold * 100}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value) / 100)}
                className="flex-1"
              />
              <span className="text-sm font-mono font-medium text-gray-900 w-12">
                {(confidenceThreshold * 100).toFixed(0)}%
              </span>
            </div>
            
            {/* Results count */}
            <div className="text-sm text-gray-600 ml-auto">
              Showing {filteredComponents.length} of {results.components.length} components
            </div>
          </div>
          
          {/* Uncertainty warning */}
          {uncertainCount > 0 && !hideUncertain && (
            <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <span className="text-orange-600 text-xl">⚠️</span>
                <div className="flex-1">
                  <div className="text-sm font-medium text-orange-800">
                    {uncertainCount} uncertain {uncertainCount === 1 ? 'match' : 'matches'} detected
                  </div>
                  <div className="text-xs text-orange-700 mt-1">
                    These matches have confidence below 60% and should be manually verified. 
                    Check "Hide uncertain matches" to filter them out.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Side-by-side comparison view */}
      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Figma Column */}
          <div>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="text-purple-600">Figma Design</span>
              <span className="text-sm font-normal text-gray-500">
                ({results.summary.totalFigmaComponents} components)
              </span>
            </h2>
          </div>
          
          {/* React Column */}
          <div>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <span className="text-blue-600">React Code</span>
              <span className="text-sm font-normal text-gray-500">
                ({results.summary.totalReactComponents} components)
              </span>
            </h2>
          </div>
        </div>
        
        {/* Component pairs */}
        <div className="space-y-4 mt-4">
          {filteredComponents.map((component, index) => (
            <div
              key={index}
              className={`grid grid-cols-1 md:grid-cols-2 gap-6 p-6 rounded-lg border-2 cursor-pointer transition-all ${
                getClassificationColor(component.classification)
              } ${
                selectedComponent === component ? 'ring-4 ring-blue-300' : ''
              }`}
              onClick={() => setSelectedComponent(component)}
            >
              {/* Figma side */}
              <div>
                {component.figmaName ? (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{getClassificationIcon(component.classification)}</span>
                      <span className="font-bold text-lg">{component.figmaName}</span>
                    </div>
                    <div className="text-sm text-gray-600 mb-2">Design Component</div>
                  </div>
                ) : (
                  <div className="text-gray-400 italic">No design component</div>
                )}
              </div>
              
              {/* React side */}
              <div>
                {component.reactName ? (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{getClassificationIcon(component.classification)}</span>
                      <span className="font-bold text-lg">{component.reactName}</span>
                    </div>
                    <div className="text-sm text-gray-600 mb-2">Code Component</div>
                  </div>
                ) : (
                  <div className="text-gray-400 italic">No code implementation</div>
                )}
              </div>
              
              {/* Status bar */}
              <div className="col-span-2 pt-4 border-t border-current opacity-30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      <span className="font-medium">Confidence:</span>{' '}
                      {(component.confidence * 100).toFixed(0)}%
                    </div>
                    {component.scores && (
                      <div className="text-sm">
                        <span className="font-medium">Overall:</span>{' '}
                        {(component.scores.overall * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {component.isUncertain && (
                      <span className="text-xs px-2 py-1 rounded-full bg-orange-600 text-white font-medium">
                        ⚠️ UNCERTAIN
                      </span>
                    )}
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${getSeverityColor(component.severity)}`}>
                      {component.severity.toUpperCase()}
                    </span>
                    {component.differences.length > 0 && (
                      <span className="text-xs px-2 py-1 rounded-full bg-white font-medium">
                        {component.differences.length} differences
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Uncertainty warning inline */}
                {component.isUncertain && component.uncertaintyReason && (
                  <div className="mt-2 text-xs bg-orange-100 text-orange-800 px-3 py-2 rounded">
                    <span className="font-medium">Uncertainty Reason:</span> {component.uncertaintyReason}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        
        {filteredComponents.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No components match the current filters. Try adjusting your settings.
          </div>
        )}
      </div>
      
      {/* Detail Modal */}
      {selectedComponent && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedComponent(null)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-3">
                    <span>{getClassificationIcon(selectedComponent.classification)}</span>
                    <span>{selectedComponent.figmaName || selectedComponent.reactName}</span>
                  </h2>
                  <div className="flex items-center gap-3 flex-wrap">
                    {selectedComponent.isUncertain && (
                      <span className="text-sm px-3 py-1 rounded-full bg-orange-600 text-white font-medium">
                        ⚠️ UNCERTAIN MATCH
                      </span>
                    )}
                    <span className={`text-sm px-3 py-1 rounded-full font-medium ${getSeverityColor(selectedComponent.severity)}`}>
                      {selectedComponent.severity.toUpperCase()}
                    </span>
                    <span className="text-sm text-gray-600">
                      Confidence: {(selectedComponent.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  
                  {/* Uncertainty warning */}
                  {selectedComponent.isUncertain && selectedComponent.uncertaintyReason && (
                    <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg p-3">
                      <div className="text-sm font-medium text-orange-800 mb-1">
                        Why is this uncertain?
                      </div>
                      <div className="text-sm text-orange-700">
                        {selectedComponent.uncertaintyReason}
                      </div>
                      <div className="text-xs text-orange-600 mt-2">
                        💡 Manual verification recommended before taking action.
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setSelectedComponent(null)}
                  className="text-gray-400 hover:text-gray-600 text-3xl leading-none ml-4"
                >
                  ×
                </button>
              </div>
            </div>
            
            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Summary */}
              <div>
                <h3 className="font-bold text-lg mb-2">Summary</h3>
                <p className="text-gray-700">{selectedComponent.summary}</p>
              </div>
              
              {/* Similarity Scores */}
              {selectedComponent.scores && (
                <div>
                  <h3 className="font-bold text-lg mb-3">Similarity Scores</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(selectedComponent.scores).map(([key, value]) => (
                      <div key={key} className="bg-gray-50 p-3 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-600 capitalize">{key}</span>
                          <span className="text-sm font-bold">{(value * 100).toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              value > 0.8 ? 'bg-green-500' : value > 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${value * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Differences */}
              {selectedComponent.differences.length > 0 && (
                <div>
                  <h3 className="font-bold text-lg mb-3">Differences ({selectedComponent.differences.length})</h3>
                  <div className="space-y-3">
                    {selectedComponent.differences.map((diff, i) => (
                      <div key={i} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex items-start gap-3">
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${getSeverityColor(diff.severity)}`}>
                            {diff.severity}
                          </span>
                          <div className="flex-1">
                            <div className="font-medium text-gray-900 mb-1">{diff.description}</div>
                            {diff.expected && diff.actual && (
                              <div className="text-sm text-gray-600 space-y-1 mb-2">
                                <div><span className="font-medium">Expected:</span> <code className="bg-white px-2 py-0.5 rounded">{diff.expected}</code></div>
                                <div><span className="font-medium">Actual:</span> <code className="bg-white px-2 py-0.5 rounded">{diff.actual}</code></div>
                              </div>
                            )}
                            {diff.suggestion && (
                              <div className="text-sm text-blue-600 mt-2">
                                💡 {diff.suggestion}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* AI Reasoning */}
              {selectedComponent.aiReasoning && selectedComponent.aiReasoning.length > 0 && (
                <div>
                  <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                    <span>🤖</span>
                    <span>AI Decision-Making Process</span>
                  </h3>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="text-xs text-blue-600 mb-2 font-medium">
                      TRANSPARENT AI REASONING
                    </div>
                    <div className="space-y-1 font-mono text-xs">
                      {selectedComponent.aiReasoning.map((reason, i) => (
                        <div key={i} className={reason.trim() === '' ? 'h-2' : 'text-gray-700'}>
                          {reason}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              
              {/* Explanation */}
              <div>
                <h3 className="font-bold text-lg mb-2">Detailed Explanation</h3>
                <ul className="space-y-2">
                  {selectedComponent.explanation.map((exp, i) => (
                    <li key={i} className="text-gray-700 flex items-start gap-2">
                      <span className="text-blue-600 mt-1">•</span>
                      <span>{exp}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {/* Recommendations */}
              {selectedComponent.recommendations.length > 0 && (
                <div>
                  <h3 className="font-bold text-lg mb-2">Recommendations</h3>
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    {selectedComponent.recommendations.map((rec, i) => (
                      <div key={i} className="text-sm text-gray-700 mb-1 whitespace-pre-wrap">
                        {rec}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-4">
              <button
                onClick={() => setSelectedComponent(null)}
                className="w-full bg-gray-800 text-white py-2 px-4 rounded-lg hover:bg-gray-900 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

