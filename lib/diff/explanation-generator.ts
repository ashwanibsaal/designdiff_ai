/**
 * Explanation Generator
 * 
 * Generates human-readable explanations for diff results
 */

import type { 
  DiffClassification, 
  DiffSeverity,
  Difference,
  ExplanationContext 
} from './diff-types';
import type { SimilarityScores } from '../ai/similarity-types';

/**
 * Generate summary text for a diff result
 */
export function generateSummary(context: ExplanationContext): string {
  const { classification, scores, figmaName, reactName } = context;
  
  switch (classification) {
    case 'match':
      return `✅ ${reactName || 'Component'} successfully matches the design ${figmaName ? `"${figmaName}"` : ''} with high accuracy.`;
    
    case 'partial_mismatch':
      return `⚠️ ${reactName || 'Component'} partially matches the design ${figmaName ? `"${figmaName}"` : ''} but has some differences that should be reviewed.`;
    
    case 'missing_in_code':
      return `❌ Design component ${figmaName ? `"${figmaName}"` : ''} is missing or not properly implemented in the code.`;
    
    case 'extra_in_code':
      return `ℹ️ Component ${reactName ? `"${reactName}"` : ''} exists in code but has no corresponding design component.`;
    
    default:
      return 'Component comparison completed.';
  }
}

/**
 * Generate detailed explanations
 */
export function generateExplanations(context: ExplanationContext): string[] {
  const { classification, scores, differences, figmaName, reactName } = context;
  const explanations: string[] = [];
  
  // Classification-specific explanations
  switch (classification) {
    case 'match':
      explanations.push('This component implementation closely follows the design specifications.');
      if (scores) {
        if (scores.visual > 0.9) {
          explanations.push('Visual appearance (colors, typography, borders) matches excellently.');
        }
        if (scores.semantic > 0.9) {
          explanations.push('Component behavior and role align perfectly with design intent.');
        }
        if (scores.layout > 0.9) {
          explanations.push('Dimensions and spacing are accurately implemented.');
        }
      }
      if (differences.length === 0) {
        explanations.push('No significant differences detected - this is a high-quality implementation!');
      }
      break;
    
    case 'partial_mismatch':
      explanations.push('The implementation captures the general design intent but has notable differences.');
      if (scores) {
        if (scores.visual < 0.7) {
          explanations.push('Visual styling needs attention - colors, typography, or borders differ from design.');
        }
        if (scores.semantic < 0.7) {
          explanations.push('Component behavior or role may not fully match design expectations.');
        }
        if (scores.layout < 0.7) {
          explanations.push('Dimensions or spacing differ significantly from the design.');
        }
        if (scores.text < 0.7) {
          explanations.push('Text content differs from what\'s shown in the design.');
        }
      }
      break;
    
    case 'missing_in_code':
      if (figmaName) {
        explanations.push(`The design includes a component "${figmaName}" that is not implemented in the current codebase.`);
      } else {
        explanations.push('This design component is not implemented in the current codebase.');
      }
      explanations.push('This may be intentional if this feature is not yet developed, or it could be an oversight.');
      break;
    
    case 'extra_in_code':
      if (reactName) {
        explanations.push(`The code includes a component "${reactName}" that has no matching design.`);
      } else {
        explanations.push('This component exists in code but has no matching design.');
      }
      explanations.push('This could be a custom implementation, utility component, or may need design documentation.');
      break;
  }
  
  // Add difference-specific explanations
  if (differences.length > 0) {
    const severityCounts = {
      critical: differences.filter(d => d.severity === 'critical').length,
      high: differences.filter(d => d.severity === 'high').length,
      medium: differences.filter(d => d.severity === 'medium').length,
      low: differences.filter(d => d.severity === 'low').length,
    };
    
    const totalIssues = differences.length;
    explanations.push(`Found ${totalIssues} difference${totalIssues > 1 ? 's' : ''} between design and implementation.`);
    
    if (severityCounts.critical > 0) {
      explanations.push(`⚠️ ${severityCounts.critical} critical issue${severityCounts.critical > 1 ? 's' : ''} requiring immediate attention.`);
    }
    if (severityCounts.high > 0) {
      explanations.push(`${severityCounts.high} high-priority difference${severityCounts.high > 1 ? 's' : ''} should be addressed soon.`);
    }
    if (severityCounts.medium > 0) {
      explanations.push(`${severityCounts.medium} medium-priority difference${severityCounts.medium > 1 ? 's' : ''} detected.`);
    }
  }
  
  return explanations;
}

/**
 * Generate recommendations for fixing differences
 */
export function generateRecommendations(
  differences: Difference[],
  classification: DiffClassification
): string[] {
  const recommendations: string[] = [];
  
  // Classification-specific recommendations
  if (classification === 'missing_in_code') {
    recommendations.push('Implement this component according to the design specifications.');
    recommendations.push('Review the design file for detailed component requirements.');
    return recommendations;
  }
  
  if (classification === 'extra_in_code') {
    recommendations.push('Consider creating design documentation for this component.');
    recommendations.push('Verify if this component is still needed or should be removed.');
    return recommendations;
  }
  
  // Difference-based recommendations
  const diffTypes = new Set(differences.map(d => d.type));
  
  // Group and prioritize recommendations
  const criticalDiffs = differences.filter(d => d.severity === 'critical' || d.severity === 'high');
  const mediumDiffs = differences.filter(d => d.severity === 'medium');
  const lowDiffs = differences.filter(d => d.severity === 'low');
  
  // Add critical/high recommendations first
  if (criticalDiffs.length > 0) {
    recommendations.push('🔴 High Priority:');
    criticalDiffs.forEach(diff => {
      if (diff.suggestion) {
        recommendations.push(`  • ${diff.suggestion}`);
      }
    });
  }
  
  // Add medium recommendations
  if (mediumDiffs.length > 0) {
    recommendations.push('🟡 Medium Priority:');
    mediumDiffs.forEach(diff => {
      if (diff.suggestion) {
        recommendations.push(`  • ${diff.suggestion}`);
      }
    });
  }
  
  // Add low recommendations (limit to most important)
  if (lowDiffs.length > 0 && lowDiffs.length <= 3) {
    recommendations.push('🟢 Low Priority:');
    lowDiffs.forEach(diff => {
      if (diff.suggestion) {
        recommendations.push(`  • ${diff.suggestion}`);
      }
    });
  } else if (lowDiffs.length > 3) {
    recommendations.push(`🟢 ${lowDiffs.length} minor improvements available - review diff details for specifics.`);
  }
  
  // Add general recommendations based on difference types
  if (diffTypes.has('color')) {
    recommendations.push('Review and update color values to match the design system.');
  }
  if (diffTypes.has('typography')) {
    recommendations.push('Ensure typography (font size, weight, line height) matches design specifications.');
  }
  if (diffTypes.has('spacing')) {
    recommendations.push('Adjust padding and margin to match the design layout.');
  }
  if (diffTypes.has('dimensions')) {
    recommendations.push('Review component dimensions - width and height should match design.');
  }
  
  // If no specific recommendations but we have differences
  if (recommendations.length === 0 && differences.length > 0) {
    recommendations.push('Review the detected differences and update implementation to match design.');
  }
  
  // Add success message if everything is good
  if (differences.length === 0 && classification === 'match') {
    recommendations.push('✅ No changes needed - implementation matches design!');
  }
  
  return recommendations;
}

/**
 * Generate overall report summary
 */
export function generateOverallSummary(
  totalFigma: number,
  totalReact: number,
  matches: number,
  partialMismatches: number,
  missingInCode: number,
  extraInCode: number,
  overallScore: number
): string {
  const matchRate = totalFigma > 0 ? (matches / totalFigma * 100).toFixed(1) : '0';
  
  let summary = `Design-Code Comparison Summary:\n\n`;
  
  summary += `📊 Components Analyzed:\n`;
  summary += `  • Design (Figma): ${totalFigma}\n`;
  summary += `  • Code (React): ${totalReact}\n\n`;
  
  summary += `📈 Results:\n`;
  summary += `  • ✅ Matches: ${matches} (${matchRate}% of design)\n`;
  summary += `  • ⚠️ Partial Mismatches: ${partialMismatches}\n`;
  summary += `  • ❌ Missing in Code: ${missingInCode}\n`;
  summary += `  • ℹ️ Extra in Code: ${extraInCode}\n\n`;
  
  summary += `🎯 Overall Implementation Quality: ${overallScore.toFixed(1)}/100\n\n`;
  
  // Assessment
  if (overallScore >= 90) {
    summary += `🎉 Excellent! The implementation closely matches the design with minimal differences.`;
  } else if (overallScore >= 75) {
    summary += `👍 Good implementation. Some minor differences should be reviewed.`;
  } else if (overallScore >= 60) {
    summary += `⚠️ Fair implementation. Several differences need attention.`;
  } else if (overallScore >= 40) {
    summary += `⚠️ Implementation has significant differences from design. Review recommended.`;
  } else {
    summary += `❌ Implementation differs substantially from design. Major updates needed.`;
  }
  
  return summary;
}

/**
 * Format a difference for display
 */
export function formatDifference(diff: Difference): string {
  const severityIcon = {
    none: '  ',
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    critical: '🔴',
  };
  
  let formatted = `${severityIcon[diff.severity]} ${diff.description}`;
  
  if (diff.expected && diff.actual) {
    formatted += `\n   Expected: ${diff.expected}`;
    formatted += `\n   Actual: ${diff.actual}`;
  }
  
  if (diff.suggestion) {
    formatted += `\n   💡 ${diff.suggestion}`;
  }
  
  return formatted;
}

/**
 * Calculate confidence score for a diff result
 */
export function calculateDiffConfidence(
  classification: DiffClassification,
  matchConfidence: number,
  differencesCount: number,
  scores?: SimilarityScores
): number {
  let confidence = 0.5; // Base confidence
  
  switch (classification) {
    case 'match':
      // High base confidence for matches
      confidence = 0.9;
      // Boost if we have high similarity scores
      if (scores && scores.overall > 0.85) {
        confidence += 0.05;
      }
      // Reduce slightly if there are minor differences
      if (differencesCount > 0) {
        confidence -= differencesCount * 0.02;
      }
      break;
    
    case 'partial_mismatch':
      // Medium confidence for partial matches
      confidence = 0.7;
      // Use the match confidence from AI
      if (matchConfidence > 0) {
        confidence = (confidence + matchConfidence) / 2;
      }
      // Reduce based on number of differences
      if (differencesCount > 5) {
        confidence -= 0.1;
      }
      break;
    
    case 'missing_in_code':
      // High confidence for missing (clear case)
      confidence = 0.85;
      // Unless we had a low-confidence match that was rejected
      if (matchConfidence > 0.3 && matchConfidence < 0.5) {
        confidence = 0.6;
      }
      break;
    
    case 'extra_in_code':
      // High confidence for extra (clear case)
      confidence = 0.9;
      break;
  }
  
  // Clamp to 0-1
  return Math.max(0, Math.min(1, confidence));
}

