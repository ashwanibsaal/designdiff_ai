# Diff Engine

## Overview

The Diff Engine is a comprehensive system for comparing Figma designs with React implementations. It automatically classifies components, detects differences, and provides plain-language explanations with actionable recommendations.

## Features

✨ **Smart Classification**
- **Match**: High similarity, implementation matches design
- **Partial Mismatch**: Medium similarity, some differences exist
- **Missing in Code**: Figma component not implemented
- **Extra in Code**: React component with no design

🔍 **Detailed Difference Detection**
- Colors (background, text, borders)
- Typography (font size, weight, line height)
- Dimensions (width, height, aspect ratio)
- Spacing (padding, margin)
- Borders (radius, width, style)
- Text content
- Component roles and behavior

📊 **Confidence Scoring**
- Each result includes a confidence score (0-1)
- Based on similarity scores and difference count
- Helps prioritize which results to trust

💬 **Plain Language Explanations**
- Human-readable summaries
- Detailed explanations for each difference
- Actionable recommendations
- Prioritized by severity

## Architecture

```
lib/diff/
├── diff-types.ts              # TypeScript type definitions
├── classifier.ts              # Classification and difference detection
├── explanation-generator.ts   # Plain language generation
├── diff-engine.ts            # Main orchestrator
└── index.ts                  # Public API

app/api/
└── diff/
    └── route.ts              # HTTP API endpoint
```

## Quick Start

### 1. Generate Fingerprints

First, generate fingerprints for your components:

```typescript
// For React components
const reactFingerprint = await renderAndFingerprint(componentPath);

// For Figma components
const figmaFingerprint = await fetchAndFingerprintFigma(figmaUrl);
```

### 2. Run Diff Engine

#### Option A: Full Report

```typescript
import { generateDiffReport } from '@/lib/diff';

const report = generateDiffReport(
  [{ name: 'Figma Button', fingerprint: figmaFp }],
  [{ name: 'React Button', fingerprint: reactFp }],
  {
    matchThreshold: 0.8,
    partialThreshold: 0.5,
    includeMinorIssues: true,
  }
);

console.log(report.overallSummary);
console.log(`Matches: ${report.summary.matches}`);
console.log(`Missing: ${report.summary.missingInCode}`);
```

#### Option B: Compare Two Components

```typescript
import { compareComponents } from '@/lib/diff';

const diff = compareComponents(
  { name: 'Figma Button', fingerprint: figmaFp },
  { name: 'React Button', fingerprint: reactFp }
);

console.log(diff.classification); // 'match' | 'partial_mismatch' | etc.
console.log(diff.summary);
console.log(diff.recommendations);
```

### 3. Use HTTP API

```bash
# Full report
curl -X POST http://localhost:3000/api/diff \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "full_report",
    "figmaComponents": [
      { "name": "Button", "fingerprint": {...} }
    ],
    "reactComponents": [
      { "name": "CustomButton", "fingerprint": {...} }
    ],
    "options": {
      "matchThreshold": 0.8,
      "includeMinorIssues": true
    }
  }'

# Compare two
curl -X POST http://localhost:3000/api/diff \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "compare_two",
    "figmaComponent": { "name": "Button", "fingerprint": {...} },
    "reactComponent": { "name": "CustomButton", "fingerprint": {...} }
  }'
```

## API Reference

### Types

#### `DiffClassification`

```typescript
type DiffClassification = 
  | 'match'              // High similarity
  | 'partial_mismatch'   // Medium similarity
  | 'missing_in_code'    // No React component
  | 'extra_in_code';     // No Figma component
```

#### `DiffSeverity`

```typescript
type DiffSeverity = 'none' | 'low' | 'medium' | 'high' | 'critical';
```

#### `Difference`

```typescript
interface Difference {
  type: DifferenceType;      // 'color' | 'typography' | 'spacing' | etc.
  severity: DiffSeverity;
  description: string;       // Human-readable explanation
  expected?: string;         // Expected value from Figma
  actual?: string;           // Actual value from React
  suggestion?: string;       // How to fix it
}
```

#### `ComponentDiff`

```typescript
interface ComponentDiff {
  classification: DiffClassification;
  confidence: number;        // 0-1
  severity: DiffSeverity;
  
  figmaComponent?: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  reactComponent?: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  
  scores?: SimilarityScores;
  differences: Difference[];
  
  summary: string;           // Plain language summary
  explanation: string[];     // Detailed explanations
  recommendations: string[]; // Action items
  
  timestamp: string;
}
```

#### `DiffReport`

```typescript
interface DiffReport {
  summary: {
    totalFigmaComponents: number;
    totalReactComponents: number;
    matches: number;
    partialMismatches: number;
    missingInCode: number;
    extraInCode: number;
    overallScore: number;      // 0-100
    avgConfidence: number;
  };
  
  results: {
    matches: ComponentDiff[];
    partialMismatches: ComponentDiff[];
    missingInCode: ComponentDiff[];
    extraInCode: ComponentDiff[];
  };
  
  overallSummary: string;
  criticalIssues: ComponentDiff[];
  
  prioritizedRecommendations: {
    critical: string[];
    high: string[];
    medium: string[];
    low: string[];
  };
  
  timestamp: string;
  version: string;
}
```

### Functions

#### `generateDiffReport()`

Generate comprehensive diff report for all components.

```typescript
function generateDiffReport(
  figmaComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  reactComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  options?: DiffOptions
): DiffReport
```

**Options:**
```typescript
interface DiffOptions {
  matchThreshold?: number;         // Default: 0.8
  partialThreshold?: number;       // Default: 0.5
  minConfidence?: number;          // Default: 0.4
  colorTolerance?: number;         // Default: 10 (RGB)
  dimensionTolerance?: number;     // Default: 0.1 (10%)
  spacingTolerance?: number;       // Default: 5 (px)
  includeMinorIssues?: boolean;    // Default: true
  generateRecommendations?: boolean; // Default: true
  verboseExplanations?: boolean;   // Default: false
}
```

#### `compareComponents()`

Compare two specific components.

```typescript
function compareComponents(
  figmaComponent: { name: string; fingerprint: ComponentFingerprint },
  reactComponent: { name: string; fingerprint: ComponentFingerprint },
  options?: DiffOptions
): ComponentDiff
```

## Classification Logic

### Match (✅)

**Criteria:**
- Overall similarity score ≥ 0.8 (default)
- Confidence ≥ minimum threshold

**Confidence Factors:**
- Base: 0.9
- +0.05 if overall score > 0.85
- -0.02 per minor difference

**Example:**
```typescript
{
  classification: 'match',
  confidence: 0.92,
  severity: 'low',
  summary: '✅ CustomButton successfully matches the design "Button" with high accuracy.',
  differences: [
    {
      type: 'color',
      severity: 'low',
      description: 'Background color differs slightly',
      expected: '#007AFF',
      actual: '#0077FF'
    }
  ]
}
```

### Partial Mismatch (⚠️)

**Criteria:**
- Overall similarity score ≥ 0.5 and < 0.8 (default)
- Confidence ≥ minimum threshold

**Confidence Factors:**
- Base: 0.7
- Averaged with AI match confidence
- -0.1 if > 5 differences

**Example:**
```typescript
{
  classification: 'partial_mismatch',
  confidence: 0.68,
  severity: 'medium',
  summary: '⚠️ CustomButton partially matches the design "Button" but has some differences.',
  differences: [
    {
      type: 'typography',
      severity: 'medium',
      description: 'Font size differs from design',
      expected: '16px',
      actual: '14px',
      suggestion: 'Adjust font size to match design (16px)'
    },
    {
      type: 'spacing',
      severity: 'medium',
      description: 'Padding differs from design',
      expected: '12px',
      actual: '8px'
    }
  ]
}
```

### Missing in Code (❌)

**Criteria:**
- Figma component has no React match, OR
- Similarity score < 0.5 (default), OR
- Confidence < minimum threshold

**Confidence Factors:**
- Base: 0.85
- 0.6 if low-confidence match was rejected

**Example:**
```typescript
{
  classification: 'missing_in_code',
  confidence: 0.85,
  severity: 'high',
  summary: '❌ Design component "IconButton" is missing or not properly implemented.',
  differences: [],
  recommendations: [
    'Implement this component according to the design specifications.',
    'Review the design file for detailed component requirements.'
  ]
}
```

### Extra in Code (ℹ️)

**Criteria:**
- React component has no Figma match

**Confidence Factors:**
- Base: 0.9 (high confidence - clear case)

**Example:**
```typescript
{
  classification: 'extra_in_code',
  confidence: 0.9,
  severity: 'low',
  summary: 'ℹ️ Component "Tooltip" exists in code but has no corresponding design.',
  differences: [],
  recommendations: [
    'Consider creating design documentation for this component.',
    'Verify if this component is still needed or should be removed.'
  ]
}
```

## Difference Detection

### Color Differences

**Detection:**
- Parse hex colors to RGB
- Calculate Euclidean distance
- Compare against tolerance (default: 10)

**Severity:**
- High: RGB diff > 50
- Medium: RGB diff > 25
- Low: RGB diff > tolerance

**Example:**
```typescript
{
  type: 'color',
  severity: 'medium',
  description: 'Background color differs from design',
  expected: '#007AFF',
  actual: '#0066CC',
  suggestion: 'Update background color to match design (#007AFF)'
}
```

### Typography Differences

**Detection:**
- Compare font sizes (percentage difference)
- Compare font weights (absolute difference)
- Compare line heights

**Severity:**
- High: Size diff > 30%
- Medium: Size diff > 20% or weight diff > 100
- Low: Size diff > 10%

**Example:**
```typescript
{
  type: 'typography',
  severity: 'high',
  description: 'Font size differs from design',
  expected: '24px',
  actual: '16px',
  suggestion: 'Adjust font size to match design (24px)'
}
```

### Dimension Differences

**Detection:**
- Compare width and height (percentage difference)
- Check against tolerance (default: 10%)

**Severity:**
- High: > 50% difference
- Medium: > 25% difference
- Low: > tolerance

### Spacing Differences

**Detection:**
- Compare average padding and margin
- Check against tolerance (default: 5px)

**Severity:**
- Medium: > 20px difference
- Low: > tolerance

### Border Differences

**Detection:**
- Compare border radius (absolute difference)
- Compare border presence (boolean)

**Severity:**
- Medium: Radius diff > 10px or presence mismatch
- Low: Radius diff > 2px

### Text Content Differences

**Detection:**
- Case-insensitive comparison
- Exact match required

**Severity:**
- Low: Always low (content may be dynamic)

### Role Differences

**Detection:**
- Compare semantic roles (button, input, card, etc.)

**Severity:**
- High: Always high (fundamental mismatch)

## Explanation Generation

### Summary

Generated based on classification:

```typescript
// Match
'✅ CustomButton successfully matches the design "Button" with high accuracy.'

// Partial Mismatch
'⚠️ CustomButton partially matches the design "Button" but has some differences.'

// Missing in Code
'❌ Design component "Button" is missing or not properly implemented.'

// Extra in Code
'ℹ️ Component "Tooltip" exists in code but has no corresponding design.'
```

### Detailed Explanations

Includes:
- Classification-specific context
- Similarity score analysis
- Difference count and severity breakdown
- Specific issues highlighted

### Recommendations

Prioritized by severity:
- 🔴 Critical/High Priority
- 🟡 Medium Priority
- 🟢 Low Priority

Format:
```
🔴 High Priority:
  • Update background color to match design (#007AFF)
  • Adjust font size to match design (16px)

🟡 Medium Priority:
  • Adjust padding to match design (12px average)

🟢 Low Priority:
  • Update text content to match design: "Submit"
```

## Overall Report

### Summary Statistics

```typescript
{
  totalFigmaComponents: 10,
  totalReactComponents: 12,
  matches: 7,              // 70% match rate
  partialMismatches: 2,
  missingInCode: 1,
  extraInCode: 2,
  overallScore: 78.5,      // 0-100 scale
  avgConfidence: 0.82
}
```

### Overall Score Calculation

```
overallScore = (matches × 100 + partialMismatches × 60) / totalFigmaComponents
```

- Perfect match: 100 points
- Partial match: 60 points
- Missing: 0 points

### Assessment Levels

- **90-100**: 🎉 Excellent! Closely matches design
- **75-89**: 👍 Good implementation, minor differences
- **60-74**: ⚠️ Fair implementation, several differences
- **40-59**: ⚠️ Significant differences, review recommended
- **0-39**: ❌ Substantial differences, major updates needed

## Examples

### Example 1: Complete Workflow

```typescript
import { generateDiffReport } from '@/lib/diff';

// 1. Get fingerprints (from previous steps)
const figmaFingerprints = [...]; // From Figma API
const reactFingerprints = [...]; // From rendering pipeline

// 2. Generate diff report
const report = generateDiffReport(figmaFingerprints, reactFingerprints, {
  matchThreshold: 0.8,
  includeMinorIssues: true,
  generateRecommendations: true,
});

// 3. Display results
console.log(report.overallSummary);
console.log(`\nOverall Score: ${report.summary.overallScore.toFixed(1)}/100`);

// 4. Show critical issues
if (report.criticalIssues.length > 0) {
  console.log('\n🔴 Critical Issues:');
  report.criticalIssues.forEach(issue => {
    console.log(`  • ${issue.summary}`);
    issue.differences.forEach(diff => {
      console.log(`    - ${diff.description}`);
    });
  });
}

// 5. Show matches
console.log(`\n✅ Matches (${report.results.matches.length}):`);
report.results.matches.forEach(match => {
  console.log(`  • ${match.reactComponent?.name} ← ${match.figmaComponent?.name}`);
});

// 6. Show missing
if (report.results.missingInCode.length > 0) {
  console.log(`\n❌ Missing in Code (${report.results.missingInCode.length}):`);
  report.results.missingInCode.forEach(missing => {
    console.log(`  • ${missing.figmaComponent?.name}`);
  });
}
```

### Example 2: Custom Tolerances

```typescript
const report = generateDiffReport(figmaFps, reactFps, {
  colorTolerance: 5,        // Stricter color matching
  dimensionTolerance: 0.05, // 5% dimension tolerance
  spacingTolerance: 2,      // 2px spacing tolerance
  includeMinorIssues: false, // Only show medium+ issues
});
```

### Example 3: Quick Component Check

```typescript
import { compareComponents } from '@/lib/diff';

const diff = compareComponents(
  { name: 'Figma Button', fingerprint: figmaFp },
  { name: 'React Button', fingerprint: reactFp }
);

if (diff.classification === 'match') {
  console.log('✅ Implementation matches design!');
} else {
  console.log(`⚠️ ${diff.summary}`);
  console.log('\nRecommendations:');
  diff.recommendations.forEach(rec => console.log(`  ${rec}`));
}
```

## Performance

- **Fingerprint comparison**: ~1-2ms per pair
- **Difference detection**: ~5-10ms per component
- **Full report (50 components)**: ~500-1000ms
- **Memory usage**: ~2KB per component diff

## Best Practices

1. **Set Appropriate Thresholds**: Adjust based on your quality standards
2. **Review Critical Issues First**: Focus on high-severity differences
3. **Use Tolerances Wisely**: Design systems may have acceptable variations
4. **Batch Processing**: Generate full reports for comprehensive analysis
5. **Track Over Time**: Monitor overall scores to detect drift

## Troubleshooting

### Low Overall Score

- Check if components are properly matched (names may differ)
- Review partial mismatches for common issues
- Adjust tolerances if design system allows variations

### Too Many False Positives

- Increase tolerances (color, dimension, spacing)
- Raise `matchThreshold` to be more lenient
- Set `includeMinorIssues: false`

### Missing Matches

- Lower `minConfidence` threshold
- Check component names and fingerprint quality
- Review AI matching results

## Related Documentation

- [AI Similarity Matching](../ai/AI_MATCHING_README.md)
- [Component Fingerprinting](../renderer/FINGERPRINT_README.md)
- [Figma Ingestion](../figma/FIGMA_README.md)

---

**Built for design-code alignment at scale**

