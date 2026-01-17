/**
 * AI Reasoning Generator
 * 
 * Generates transparent explanations of AI decision-making process
 */

import type { ComponentFingerprint } from '../renderer/fingerprint-types';
import type { SimilarityScores } from '../ai/similarity-types';
import type { DiffClassification } from './diff-types';

/**
 * Generate AI reasoning for a classification decision
 */
export function generateAIReasoning(
  classification: DiffClassification,
  confidence: number,
  scores: SimilarityScores | undefined,
  figmaFingerprint?: ComponentFingerprint,
  reactFingerprint?: ComponentFingerprint
): string[] {
  const reasoning: string[] = [];
  
  // Explain the classification decision
  reasoning.push('🤖 AI Classification Process:');
  
  switch (classification) {
    case 'match':
      reasoning.push(
        `• Overall similarity score (${((scores?.overall || 0) * 100).toFixed(1)}%) exceeded match threshold (80%)`
      );
      reasoning.push(
        `• High confidence (${(confidence * 100).toFixed(1)}%) indicates reliable match`
      );
      if (scores) {
        const strongDimensions = [];
        if (scores.semantic > 0.8) strongDimensions.push('semantic behavior');
        if (scores.visual > 0.8) strongDimensions.push('visual appearance');
        if (scores.layout > 0.8) strongDimensions.push('layout structure');
        if (scores.text > 0.8) strongDimensions.push('text content');
        
        if (strongDimensions.length > 0) {
          reasoning.push(
            `• Strong alignment in: ${strongDimensions.join(', ')}`
          );
        }
      }
      break;
    
    case 'partial_mismatch':
      reasoning.push(
        `• Overall similarity score (${((scores?.overall || 0) * 100).toFixed(1)}%) between partial (50%) and match (80%) thresholds`
      );
      reasoning.push(
        `• Medium confidence (${(confidence * 100).toFixed(1)}%) suggests components are related but have differences`
      );
      if (scores) {
        const weakDimensions = [];
        if (scores.semantic < 0.7) weakDimensions.push(`semantic (${(scores.semantic * 100).toFixed(0)}%)`);
        if (scores.visual < 0.7) weakDimensions.push(`visual (${(scores.visual * 100).toFixed(0)}%)`);
        if (scores.layout < 0.7) weakDimensions.push(`layout (${(scores.layout * 100).toFixed(0)}%)`);
        if (scores.text < 0.7) weakDimensions.push(`text (${(scores.text * 100).toFixed(0)}%)`);
        
        if (weakDimensions.length > 0) {
          reasoning.push(
            `• Lower scores in: ${weakDimensions.join(', ')}`
          );
        }
      }
      break;
    
    case 'missing_in_code':
      if (scores && scores.overall > 0) {
        reasoning.push(
          `• Best match had only ${(scores.overall * 100).toFixed(1)}% similarity (below 50% threshold)`
        );
        reasoning.push(
          `• No React component found with sufficient similarity to this design`
        );
      } else {
        reasoning.push(
          `• No React component candidates found for comparison`
        );
      }
      reasoning.push(
        `• Classified as missing in code implementation`
      );
      break;
    
    case 'extra_in_code':
      reasoning.push(
        `• No corresponding Figma design component found`
      );
      reasoning.push(
        `• This React component may be a custom implementation or utility`
      );
      break;
  }
  
  // Explain confidence factors
  if (confidence < 0.6) {
    reasoning.push('');
    reasoning.push('⚠️ Low Confidence Factors:');
    
    if (scores) {
      const scoreVariance = Math.sqrt(
        Math.pow(scores.semantic - scores.overall, 2) +
        Math.pow(scores.visual - scores.overall, 2) +
        Math.pow(scores.layout - scores.overall, 2) +
        Math.pow(scores.text - scores.overall, 2)
      ) / 4;
      
      if (scoreVariance > 0.2) {
        reasoning.push(
          `• Inconsistent scores across dimensions (variance: ${(scoreVariance * 100).toFixed(1)}%)`
        );
      }
    }
    
    if (figmaFingerprint && reactFingerprint) {
      const rolesDiffer = figmaFingerprint.semantic.role !== reactFingerprint.semantic.role;
      if (rolesDiffer) {
        reasoning.push(
          `• Different component roles: ${figmaFingerprint.semantic.role} vs ${reactFingerprint.semantic.role}`
        );
      }
    }
    
    reasoning.push(
      `• Consider this match uncertain - manual review recommended`
    );
  }
  
  // Explain key matching factors
  if (figmaFingerprint && reactFingerprint && scores) {
    reasoning.push('');
    reasoning.push('📊 Matching Analysis:');
    
    // Role matching
    if (figmaFingerprint.semantic.role === reactFingerprint.semantic.role) {
      reasoning.push(
        `• ✓ Both components are ${figmaFingerprint.semantic.role}s (role match boost)`
      );
    }
    
    // Dimension similarity
    const figmaAR = figmaFingerprint.visual.layout.aspectRatio;
    const reactAR = reactFingerprint.visual.layout.aspectRatio;
    const arDiff = Math.abs(figmaAR - reactAR);
    
    if (arDiff < 0.2) {
      reasoning.push(
        `• ✓ Similar aspect ratios (${figmaAR.toFixed(2)} vs ${reactAR.toFixed(2)})`
      );
    }
    
    // Text content
    const figmaText = figmaFingerprint.semantic.content.text.join(' ').trim();
    const reactText = reactFingerprint.semantic.content.text.join(' ').trim();
    
    if (figmaText && reactText) {
      if (figmaText.toLowerCase() === reactText.toLowerCase()) {
        reasoning.push(
          `• ✓ Identical text content: "${figmaText}"`
        );
      } else if (figmaText.toLowerCase().includes(reactText.toLowerCase()) || 
                 reactText.toLowerCase().includes(figmaText.toLowerCase())) {
        reasoning.push(
          `• ≈ Similar text content (confidence boost)`
        );
      }
    }
  }
  
  return reasoning;
}

/**
 * Generate uncertainty warning message
 */
export function generateUncertaintyWarning(
  confidence: number,
  classification: DiffClassification
): string {
  if (confidence >= 0.6) return '';
  
  if (confidence < 0.4) {
    return `⚠️ VERY LOW CONFIDENCE (${(confidence * 100).toFixed(0)}%): This match is highly uncertain and may be incorrect. Manual verification strongly recommended.`;
  } else if (confidence < 0.5) {
    return `⚠️ LOW CONFIDENCE (${(confidence * 100).toFixed(0)}%): This match has significant uncertainty. Please verify manually.`;
  } else {
    return `⚠️ UNCERTAIN MATCH (${(confidence * 100).toFixed(0)}%): This classification has lower confidence than typical matches. Review recommended.`;
  }
}

/**
 * Check if a match should be marked as uncertain
 */
export function isUncertainMatch(
  confidence: number,
  uncertaintyThreshold: number
): boolean {
  return confidence < uncertaintyThreshold;
}

/**
 * Generate detailed reasoning for why a match is uncertain
 */
export function generateUncertaintyReason(
  confidence: number,
  scores: SimilarityScores | undefined,
  classification: DiffClassification
): string {
  const reasons: string[] = [];
  
  if (confidence < 0.6) {
    reasons.push(`Low confidence score (${(confidence * 100).toFixed(0)}%)`);
  }
  
  if (scores) {
    const scoreVariance = Math.sqrt(
      Math.pow(scores.semantic - scores.overall, 2) +
      Math.pow(scores.visual - scores.overall, 2) +
      Math.pow(scores.layout - scores.overall, 2) +
      Math.pow(scores.text - scores.overall, 2)
    ) / 4;
    
    if (scoreVariance > 0.25) {
      reasons.push('Inconsistent scores across dimensions');
    }
    
    if (scores.overall < 0.6) {
      reasons.push(`Low overall similarity (${(scores.overall * 100).toFixed(0)}%)`);
    }
  }
  
  if (classification === 'partial_mismatch' && confidence < 0.7) {
    reasons.push('Significant differences detected between design and code');
  }
  
  if (reasons.length === 0) {
    return 'Below standard confidence threshold for reliable matches';
  }
  
  return reasons.join('; ');
}

