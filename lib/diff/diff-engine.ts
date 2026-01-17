/**
 * Diff Engine
 * 
 * Main orchestrator for comparing Figma designs with React implementations
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';
import { findMatches } from '../ai/similarity-matcher';
import type { MatchingOptions, MatchingResult } from '../ai/similarity-types';
import type { 
  ComponentDiff, 
  DiffReport, 
  DiffOptions,
  Difference,
  DiffClassification,
  ExplanationContext,
} from './diff-types';
import {
  classifyComparison,
  calculateSeverity,
  detectAllDifferences,
} from './classifier';
import {
  generateSummary,
  generateExplanations,
  generateRecommendations,
  generateOverallSummary,
  calculateDiffConfidence,
} from './explanation-generator';
import {
  generateAIReasoning,
  isUncertainMatch,
  generateUncertaintyReason,
} from './ai-reasoning-generator';

/**
 * Compare Figma and React components and generate comprehensive diff report
 */
export function generateDiffReport(
  figmaComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  reactComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  options: DiffOptions & MatchingOptions = {}
): DiffReport {
  console.log('\n=== Diff Engine Started ===');
  console.log(`Figma components: ${figmaComponents.length}`);
  console.log(`React components: ${reactComponents.length}`);
  console.log('Options:', options);
  
  const startTime = Date.now();
  
  // Step 1: Find matches using AI
  console.log('\n[Diff Engine] Step 1: Finding matches with AI...');
  const matchingResult: MatchingResult = findMatches(
    figmaComponents,
    reactComponents,
    {
      minConfidence: options.minConfidence ?? 0.4,
      topN: Math.max(figmaComponents.length, reactComponents.length) * 2, // Get all potential matches
      weights: options.weights,
      useAIEmbeddings: options.useAIEmbeddings,
    }
  );
  
  console.log(`[Diff Engine] Found ${matchingResult.matches.length} potential matches`);
  
  // Step 2: Process matches and classify
  console.log('\n[Diff Engine] Step 2: Processing matches and classifying...');
  const processedDiffs: ComponentDiff[] = [];
  const matchedFigmaNames = new Set<string>();
  const matchedReactNames = new Set<string>();
  
  // Process AI matches
  for (const match of matchingResult.matches) {
    const figmaComp = match.figmaComponent;
    const reactComp = match.reactComponent;
    
    // Classify the match
    const classification = classifyComparison(
      match.scores,
      match.confidence,
      figmaComp,
      reactComp,
      options
    );
    
    // Detect differences (only for matches and partial mismatches)
    let differences: Difference[] = [];
    if (classification === 'match' || classification === 'partial_mismatch') {
      differences = detectAllDifferences(
        figmaComp.fingerprint,
        reactComp.fingerprint,
        options
      );
      
      // Filter out minor issues if requested
      if (!options.includeMinorIssues) {
        differences = differences.filter(d => d.severity !== 'low');
      }
      
      matchedFigmaNames.add(figmaComp.name);
      matchedReactNames.add(reactComp.name);
    }
    
    const severity = calculateSeverity(differences);
    const confidence = calculateDiffConfidence(
      classification,
      match.confidence,
      differences.length,
      match.scores
    );
    
    const context = {
      classification,
      scores: match.scores,
      differences,
      figmaName: figmaComp.name,
      reactName: reactComp.name,
    };
    
    const summary = generateSummary(context);
    const explanations = generateExplanations(context);
    const recommendations = options.generateRecommendations !== false
      ? generateRecommendations(differences, classification)
      : [];
    
    // Generate AI reasoning for transparency
    const aiReasoning = generateAIReasoning(
      classification,
      confidence,
      match.scores,
      figmaComp.fingerprint,
      reactComp.fingerprint
    );
    
    // Check if match is uncertain
    const uncertaintyThreshold = options.uncertaintyThreshold ?? 0.6;
    const isUncertain = isUncertainMatch(confidence, uncertaintyThreshold);
    const uncertaintyReason = isUncertain
      ? generateUncertaintyReason(confidence, match.scores, classification)
      : undefined;
    
    processedDiffs.push({
      classification,
      confidence,
      severity,
      isUncertain,
      uncertaintyReason,
      figmaComponent: figmaComp,
      reactComponent: reactComp,
      scores: match.scores,
      differences,
      summary,
      explanation: explanations,
      aiReasoning,
      recommendations,
      timestamp: new Date().toISOString(),
    });
  }
  
  // Step 3: Handle unmatched components
  console.log('\n[Diff Engine] Step 3: Processing unmatched components...');
  
  // Missing in code (Figma components with no match)
  for (const figmaComp of figmaComponents) {
    if (!matchedFigmaNames.has(figmaComp.name)) {
      const classification = 'missing_in_code';
      const context: ExplanationContext = {
        classification: classification as DiffClassification,
        differences: [],
        figmaName: figmaComp.name,
      };
      
      const aiReasoning = generateAIReasoning(
        classification,
        0.85,
        undefined,
        figmaComp.fingerprint,
        undefined
      );
      
      processedDiffs.push({
        classification,
        confidence: 0.85,
        severity: 'high',
        isUncertain: false, // Missing components are certain
        figmaComponent: figmaComp,
        reactComponent: undefined,
        scores: undefined,
        differences: [],
        summary: generateSummary(context),
        explanation: generateExplanations(context),
        aiReasoning,
        recommendations: generateRecommendations([], classification),
        timestamp: new Date().toISOString(),
      });
    }
  }
  
  // Extra in code (React components with no match)
  for (const reactComp of reactComponents) {
    if (!matchedReactNames.has(reactComp.name)) {
      const classification = 'extra_in_code';
      const context: ExplanationContext = {
        classification: classification as DiffClassification,
        differences: [],
        reactName: reactComp.name,
      };
      
      const aiReasoning = generateAIReasoning(
        classification,
        0.9,
        undefined,
        undefined,
        reactComp.fingerprint
      );
      
      processedDiffs.push({
        classification,
        confidence: 0.9,
        severity: 'low',
        isUncertain: false, // Extra components are certain
        figmaComponent: undefined,
        reactComponent: reactComp,
        scores: undefined,
        differences: [],
        summary: generateSummary(context),
        explanation: generateExplanations(context),
        aiReasoning,
        recommendations: generateRecommendations([], classification),
        timestamp: new Date().toISOString(),
      });
    }
  }
  
  // Step 4: Categorize results
  console.log('\n[Diff Engine] Step 4: Categorizing results...');
  const matches = processedDiffs.filter(d => d.classification === 'match');
  const partialMismatches = processedDiffs.filter(d => d.classification === 'partial_mismatch');
  const missingInCode = processedDiffs.filter(d => d.classification === 'missing_in_code');
  const extraInCode = processedDiffs.filter(d => d.classification === 'extra_in_code');
  
  console.log(`Matches: ${matches.length}`);
  console.log(`Partial Mismatches: ${partialMismatches.length}`);
  console.log(`Missing in Code: ${missingInCode.length}`);
  console.log(`Extra in Code: ${extraInCode.length}`);
  
  // Step 5: Calculate overall score
  console.log('\n[Diff Engine] Step 5: Calculating overall score...');
  
  const totalDesignComponents = figmaComponents.length;
  const matchScore = matches.length * 100;
  const partialScore = partialMismatches.length * 60;
  const missingPenalty = missingInCode.length * 0;
  
  const overallScore = totalDesignComponents > 0
    ? (matchScore + partialScore + missingPenalty) / totalDesignComponents
    : 0;
  
  const avgConfidence = processedDiffs.length > 0
    ? processedDiffs.reduce((sum, d) => sum + d.confidence, 0) / processedDiffs.length
    : 0;
  
  // Step 6: Identify critical issues
  console.log('\n[Diff Engine] Step 6: Identifying critical issues...');
  const criticalIssues = processedDiffs.filter(
    d => d.severity === 'critical' || d.severity === 'high'
  );
  
  console.log(`Critical issues found: ${criticalIssues.length}`);
  
  // Step 7: Prioritize recommendations
  console.log('\n[Diff Engine] Step 7: Prioritizing recommendations...');
  const allRecommendations = processedDiffs.flatMap(d => d.recommendations);
  
  const prioritizedRecommendations = {
    critical: allRecommendations.filter(r => r.includes('🔴') || r.includes('critical')),
    high: allRecommendations.filter(r => r.includes('High Priority')),
    medium: allRecommendations.filter(r => r.includes('🟡') || r.includes('Medium Priority')),
    low: allRecommendations.filter(r => r.includes('🟢') || r.includes('Low Priority')),
  };
  
  // Step 8: Generate overall summary
  console.log('\n[Diff Engine] Step 8: Generating overall summary...');
  const overallSummaryText = generateOverallSummary(
    figmaComponents.length,
    reactComponents.length,
    matches.length,
    partialMismatches.length,
    missingInCode.length,
    extraInCode.length,
    overallScore
  );
  
  const duration = Date.now() - startTime;
  console.log(`\n[Diff Engine] Completed in ${duration}ms`);
  console.log('=== Diff Engine Finished ===\n');
  
  // Build final report
  const report: DiffReport = {
    summary: {
      totalFigmaComponents: figmaComponents.length,
      totalReactComponents: reactComponents.length,
      matches: matches.length,
      partialMismatches: partialMismatches.length,
      missingInCode: missingInCode.length,
      extraInCode: extraInCode.length,
      overallScore,
      avgConfidence,
    },
    results: {
      matches,
      partialMismatches,
      missingInCode,
      extraInCode,
    },
    overallSummary: overallSummaryText,
    criticalIssues,
    prioritizedRecommendations,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  };
  
  return report;
}

/**
 * Quick comparison between two specific components
 */
export function compareComponents(
  figmaComponent: { name: string; fingerprint: ComponentFingerprint },
  reactComponent: { name: string; fingerprint: ComponentFingerprint },
  options: DiffOptions = {}
): ComponentDiff {
  console.log(`\n[Diff Engine] Comparing: ${figmaComponent.name} vs ${reactComponent.name}`);
  
  // Use the full diff engine with just these two components
  const report = generateDiffReport([figmaComponent], [reactComponent], options);
  
  // Return the single comparison result
  if (report.results.matches.length > 0) {
    return report.results.matches[0];
  }
  if (report.results.partialMismatches.length > 0) {
    return report.results.partialMismatches[0];
  }
  
  // Shouldn't happen, but return a default result
  return {
    classification: 'missing_in_code',
    confidence: 0,
    severity: 'high',
    isUncertain: true,
    uncertaintyReason: 'Comparison failed unexpectedly',
    figmaComponent,
    reactComponent,
    differences: [],
    summary: 'Unable to compare components',
    explanation: ['Comparison failed'],
    aiReasoning: ['⚠️ Internal error during comparison'],
    recommendations: [],
    timestamp: new Date().toISOString(),
  };
}

