# AI-Based Similarity Matching

## Overview

The AI similarity matching system provides intelligent comparison between Figma design components and React code components using multi-dimensional embeddings and machine learning techniques.

## Features

✨ **Multi-Dimensional Analysis**
- **Semantic Similarity**: Component roles, behavior, and structure
- **Visual Similarity**: Colors, typography, borders, and styling
- **Layout Similarity**: Dimensions, spacing, and positioning
- **Text Similarity**: Content and patterns

🎯 **Smart Matching**
- Confidence scoring for each match
- Weighted similarity dimensions
- Best match recommendations
- Bulk comparison support

🔍 **Flexible API**
- Find matches between component sets
- Find best match for single component
- Direct two-component comparison

## Architecture

```
lib/ai/
├── similarity-types.ts          # TypeScript types
├── embedding-generator.ts       # Feature extraction & embeddings
├── similarity-matcher.ts        # Matching algorithms
└── index.ts                     # Public API

app/api/
└── match-components/
    └── route.ts                 # HTTP API endpoint
```

## Quick Start

### 1. Generate Fingerprints

First, generate fingerprints for your components:

```typescript
import { generateFingerprint } from '@/lib/renderer';
import { extractFigmaFeatures, generateFigmaFingerprint } from '@/lib/figma';

// For React components
const reactFingerprint = generateFingerprint(
  componentName,
  renderResult.dom
);

// For Figma components
const figmaFeatures = extractFigmaFeatures(figmaNode);
const figmaFingerprint = generateFigmaFingerprint(figmaFeatures);
```

### 2. Use the Matching API

#### Option A: Programmatic Usage

```typescript
import { findMatches } from '@/lib/ai';

const result = findMatches(
  [{ name: 'Figma Button', fingerprint: figmaFingerprint }],
  [{ name: 'React Button', fingerprint: reactFingerprint }],
  {
    minConfidence: 0.5,
    topN: 10,
    weights: {
      semantic: 0.3,
      visual: 0.3,
      layout: 0.2,
      text: 0.2,
    },
  }
);

console.log('Matches:', result.matches);
console.log('Summary:', result.summary);
```

#### Option B: HTTP API

```bash
curl -X POST http://localhost:3000/api/match-components \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "findMatches",
    "figmaComponents": [
      { "name": "Button", "fingerprint": {...} }
    ],
    "reactComponents": [
      { "name": "CustomButton", "fingerprint": {...} }
    ],
    "options": {
      "minConfidence": 0.5,
      "topN": 10
    }
  }'
```

## API Reference

### Types

#### `SimilarityScores`

```typescript
interface SimilarityScores {
  semantic: number;   // 0-1: Component role and behavior
  visual: number;     // 0-1: Colors, typography, borders
  layout: number;     // 0-1: Dimensions, spacing, positioning
  text: number;       // 0-1: Text content similarity
  overall: number;    // 0-1: Weighted average
}
```

#### `MatchResult`

```typescript
interface MatchResult {
  figmaComponent: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  reactComponent: {
    name: string;
    fingerprint: ComponentFingerprint;
  };
  scores: SimilarityScores;
  confidence: number;       // 0-1: Match confidence
  rank: number;             // Position in results
  explanation: string[];    // Human-readable reasons
}
```

#### `MatchingOptions`

```typescript
interface MatchingOptions {
  minConfidence?: number;     // Default: 0.5
  topN?: number;              // Default: 10
  weights?: {
    semantic?: number;        // Default: 0.3
    visual?: number;          // Default: 0.3
    layout?: number;          // Default: 0.2
    text?: number;            // Default: 0.2
  };
  useAIEmbeddings?: boolean;  // Default: true
}
```

### Functions

#### `findMatches()`

Find best matches between two sets of components.

```typescript
function findMatches(
  figmaComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  reactComponents: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  options?: MatchingOptions
): MatchingResult
```

**Returns:**
```typescript
{
  matches: MatchResult[];
  summary: {
    totalComparisons: number;
    matchesFound: number;
    avgConfidence: number;
    highConfidenceMatches: number;   // > 0.8
    mediumConfidenceMatches: number; // 0.6-0.8
    lowConfidenceMatches: number;    // < 0.6
  };
  unmatched: {
    figma: string[];  // Unmatched Figma components
    react: string[];  // Unmatched React components
  };
}
```

#### `findBestMatch()`

Find the best match for a single component from a set of candidates.

```typescript
function findBestMatch(
  component: { name: string; fingerprint: ComponentFingerprint },
  candidates: Array<{ name: string; fingerprint: ComponentFingerprint }>,
  options?: MatchingOptions
): MatchResult | null
```

#### `compareComponents()`

Compare two specific components directly.

```typescript
function compareComponents(
  figmaComponent: { name: string; fingerprint: ComponentFingerprint },
  reactComponent: { name: string; fingerprint: ComponentFingerprint },
  options?: MatchingOptions
): MatchResult
```

## Embedding System

### Feature Extraction

The system extracts features from fingerprints into four dimensions:

#### 1. Semantic Embedding (11 dimensions)
- Component role (button, input, card, etc.)
- Interactivity (click handlers, input handlers, form elements)
- Structure (children, nesting level)
- Patterns (repeatable, composite)

#### 2. Visual Embedding (15 dimensions)
- Background color (RGBA)
- Text color (RGBA)
- Typography (font size, weight, line height)
- Borders (radius, width, presence)
- Visual complexity

#### 3. Layout Embedding (9 dimensions)
- Dimensions (width, height, aspect ratio)
- Spacing (padding, margin, gap)
- Layout type (flex, grid, block, inline, absolute)

#### 4. Text Embedding (10 dimensions)
- Text length
- Character patterns (numbers, special chars, uppercase)
- UI patterns (button text, label text, heading)
- Text statistics (vowel ratio, space ratio)

### Combined Embedding

All four dimensions are combined into a 64-dimensional vector using weighted concatenation:

- Semantic: 30% weight
- Visual: 30% weight
- Layout: 20% weight
- Text: 20% weight

### Similarity Calculation

**Cosine Similarity**: Measures angle between vectors (default)
```
similarity = (A · B) / (||A|| × ||B||)
```

**Euclidean Similarity**: Measures distance between vectors
```
similarity = 1 - min(distance / maxDistance, 1)
```

## Confidence Scoring

Confidence is calculated from multiple factors:

1. **Base Score**: Overall similarity score
2. **Role Match Boost**: +0.1 if roles match exactly
3. **Dimension Match Boost**: +0.05 if aspect ratios similar
4. **Text Match Boost**: +0.15 if text is identical, +0.1 if similar
5. **Consistency Penalty**: -0.1 if dimension scores are inconsistent

Final confidence is clamped to [0, 1].

## Match Explanation

Each match includes human-readable explanations:

- Overall confidence assessment
- Role comparison
- Semantic similarity notes
- Visual similarity notes
- Layout similarity notes
- Text content comparison

Example:
```typescript
{
  explanation: [
    "High confidence match - strong similarity across all dimensions",
    "Both are button components",
    "Strong visual match - similar colors and styling",
    "Text content is similar: \"Submit\" ≈ \"Submit Form\"",
  ]
}
```

## HTTP API Modes

### Mode 1: `findMatches`

Compare two sets of components.

**Request:**
```json
{
  "mode": "findMatches",
  "figmaComponents": [
    { "name": "Button", "fingerprint": {...} },
    { "name": "Input", "fingerprint": {...} }
  ],
  "reactComponents": [
    { "name": "CustomButton", "fingerprint": {...} },
    { "name": "FormInput", "fingerprint": {...} }
  ],
  "options": {
    "minConfidence": 0.5,
    "topN": 10
  }
}
```

**Response:**
```json
{
  "success": true,
  "mode": "findMatches",
  "result": {
    "matches": [...],
    "summary": {...},
    "unmatched": {...}
  },
  "metadata": {
    "duration": 125,
    "timestamp": "2026-01-17T10:30:00.000Z"
  }
}
```

### Mode 2: `findBestMatch`

Find best match for one component.

**Request:**
```json
{
  "mode": "findBestMatch",
  "component": { "name": "Button", "fingerprint": {...} },
  "candidates": [
    { "name": "CustomButton", "fingerprint": {...} },
    { "name": "SubmitButton", "fingerprint": {...} }
  ],
  "options": { "minConfidence": 0.6 }
}
```

**Response:**
```json
{
  "success": true,
  "mode": "findBestMatch",
  "result": {
    "figmaComponent": {...},
    "reactComponent": {...},
    "scores": {...},
    "confidence": 0.87,
    "rank": 1,
    "explanation": [...]
  },
  "metadata": {...}
}
```

### Mode 3: `compareTwo`

Compare two specific components.

**Request:**
```json
{
  "mode": "compareTwo",
  "figmaComponent": { "name": "Button", "fingerprint": {...} },
  "reactComponent": { "name": "CustomButton", "fingerprint": {...} },
  "options": {
    "weights": {
      "semantic": 0.4,
      "visual": 0.4,
      "layout": 0.1,
      "text": 0.1
    }
  }
}
```

## Examples

### Example 1: Complete Workflow

```typescript
// 1. Upload and analyze React components
const reactUpload = await fetch('/api/ingest-code', {
  method: 'POST',
  body: formData,
});
const { sessionId } = await reactUpload.json();

// 2. Get Figma design fingerprints
const figmaResult = await fetch('/api/figma-ingest', {
  method: 'POST',
  body: JSON.stringify({ figmaUrl: 'https://...' }),
});
const { fingerprints: figmaFingerprints } = await figmaResult.json();

// 3. Match components
const matchResult = await fetch('/api/match-components', {
  method: 'POST',
  body: JSON.stringify({
    mode: 'findMatches',
    figmaComponents: figmaFingerprints,
    reactComponents: reactFingerprints,
    options: {
      minConfidence: 0.5,
      topN: 10,
    },
  }),
});

const { result } = await matchResult.json();

// 4. Display results
result.matches.forEach(match => {
  console.log(`Match: ${match.figmaComponent.name} → ${match.reactComponent.name}`);
  console.log(`Confidence: ${(match.confidence * 100).toFixed(1)}%`);
  console.log(`Scores:`, match.scores);
  console.log(`Explanation:`, match.explanation.join(', '));
});
```

### Example 2: Custom Weights

Prioritize visual similarity over semantic:

```typescript
const result = findMatches(figmaComponents, reactComponents, {
  weights: {
    semantic: 0.2,  // Less weight
    visual: 0.5,    // More weight
    layout: 0.2,
    text: 0.1,
  },
});
```

### Example 3: High Confidence Only

```typescript
const result = findMatches(figmaComponents, reactComponents, {
  minConfidence: 0.8,  // Only high-confidence matches
  topN: 5,             // Top 5 only
});

console.log(`Found ${result.summary.highConfidenceMatches} high-confidence matches`);
```

## Performance

- **Embedding Generation**: ~1-2ms per component
- **Similarity Calculation**: ~0.1ms per comparison
- **Bulk Matching (100×100)**: ~1-2 seconds
- **Memory Usage**: ~1KB per component embedding

## Best Practices

1. **Fingerprint Quality**: Ensure high-quality fingerprints with rendered components
2. **Appropriate Weights**: Adjust weights based on your comparison goals
3. **Confidence Thresholds**: Use higher thresholds (0.7+) for production
4. **Batch Processing**: Use `findMatches` for bulk comparisons
5. **Match Validation**: Review match explanations for context

## Limitations

- Text matching is case-insensitive and pattern-based (not semantic NLP)
- Embeddings are deterministic (no ML model training)
- Best for UI components with clear visual/semantic features
- May struggle with very abstract or minimal designs

## Future Enhancements

- [ ] Deep learning embeddings (CLIP, Vision Transformers)
- [ ] Semantic text analysis (BERT, GPT)
- [ ] Interactive refinement and feedback loops
- [ ] Custom embedding models
- [ ] Graph-based component relationship matching

## Troubleshooting

### Low Confidence Scores

- Check fingerprint quality (render properly)
- Adjust weights to prioritize relevant dimensions
- Lower `minConfidence` threshold
- Verify component complexity isn't too different

### No Matches Found

- Ensure fingerprints are generated correctly
- Lower `minConfidence` below 0.5
- Check component types are compatible
- Verify visual features are present

### Unexpected Matches

- Increase `minConfidence` threshold
- Adjust dimension weights
- Review match explanations
- Check for duplicate or similar components

## Related Documentation

- [Component Fingerprinting](../renderer/FINGERPRINT_README.md)
- [Figma Ingestion](../figma/FIGMA_README.md)
- [AST Analysis](../ast/ANALYZER_README.md)

---

**Built with ❤️ for design-code comparison**

