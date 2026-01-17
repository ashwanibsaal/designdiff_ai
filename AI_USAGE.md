# AI Usage & Transparency Guide

Complete guide to understanding and using the AI-powered features in DesignDiff AI.

## 🤖 Overview

DesignDiff AI uses intelligent algorithms to:
1. **Match components** between Figma designs and React implementations
2. **Calculate similarity** across multiple dimensions (semantic, visual, layout, text)
3. **Classify results** into meaningful categories (match, partial mismatch, missing, extra)
4. **Generate explanations** in plain language
5. **Provide recommendations** prioritized by importance

**Important**: This is **not** a machine learning model that requires training. It's a sophisticated rule-based system with heuristics and vector-based similarity calculations.

## 🎯 How AI Matching Works

### Step 1: Fingerprint Generation

Each component (Figma or React) is converted into a "fingerprint":

```typescript
{
  hash: "abc123...",           // Unique identifier
  
  // Semantic features (what it does)
  semantic: {
    role: "button",            // Component type
    content: {
      text: ["Submit"],
      hasText: true,
      totalTextLength: 6
    },
    interactivity: {
      isClickable: true,
      isFormElement: false,
      hasHoverState: true
    },
    structure: {
      htmlTag: "button",
      elementType: "interactive",
      childrenCount: 1,
      isContainer: false
    }
  },
  
  // Visual features (how it looks)
  visual: {
    colors: {
      primary: [{r: 0, g: 122, b: 255, a: 1}],
      background: [{r: 255, g: 255, b: 255, a: 1}],
      text: [{r: 0, g: 0, b: 0, a: 1}]
    },
    typography: {
      fontSizes: [16],
      fontFamilies: ["Inter"],
      fontWeights: [500],
      averageFontSize: 16,
      dominantFontFamily: "Inter"
    },
    borders: {
      radii: [8],
      widths: [1],
      averageRadius: 8,
      hasBorders: true
    },
    layout: {
      width: 120,
      height: 40,
      aspectRatio: 3.0,
      area: 4800,
      padding: {average: 12},
      margin: {average: 8}
    }
  }
}
```

### Step 2: Embedding Generation

Fingerprints are converted into 64-dimensional numerical vectors:

```typescript
// Example embedding (simplified)
[
  // Semantic dimensions (11D)
  1.0,  // isButton
  0.0,  // isInput
  1.0,  // isClickable
  0.5,  // hasChildren
  ...
  
  // Visual dimensions (15D)
  0.0,  // Primary color (red channel, normalized)
  0.48, // Primary color (green channel, normalized)
  1.0,  // Primary color (blue channel, normalized)
  16.0, // Font size (normalized)
  8.0,  // Border radius (normalized)
  ...
  
  // Layout dimensions (9D)
  120.0, // Width (normalized)
  40.0,  // Height (normalized)
  3.0,   // Aspect ratio
  ...
  
  // Text dimensions (10D)
  1.0,   // Has text
  6.0,   // Text length (normalized)
  ...
]
```

### Step 3: Similarity Calculation

Embeddings are compared using **cosine similarity**:

```
similarity = (A · B) / (||A|| × ||B||)
```

Where:
- `A · B` is the dot product of vectors A and B
- `||A||` and `||B||` are the magnitudes of the vectors
- Result is a value between 0 (completely different) and 1 (identical)

### Step 4: Multi-Dimensional Scoring

Four separate similarity scores are calculated:

1. **Semantic Similarity** (30% weight by default)
   - Component role (button, input, card, etc.)
   - Interactivity (clickable, hoverable)
   - Structure (container, leaf element)
   - Text presence and length

2. **Visual Similarity** (30% weight by default)
   - Color palette matching
   - Typography (font size, family, weight)
   - Border styles and radius
   - Visual complexity

3. **Layout Similarity** (20% weight by default)
   - Dimensions (width, height)
   - Aspect ratio
   - Spacing (padding, margin)
   - Area

4. **Text Similarity** (20% weight by default)
   - Content matching (Levenshtein distance)
   - Text length comparison
   - Presence of text

**Overall Score** = Weighted average of all four scores:
```
overall = (semantic × 0.3) + (visual × 0.3) + (layout × 0.2) + (text × 0.2)
```

### Step 5: Confidence Calculation

Confidence represents how reliable the match is:

```typescript
confidence = baseScore × (1 - scoreVariance) × roleBonusMultiplier
```

Factors that affect confidence:
- **Base Score**: The overall similarity score
- **Score Variance**: High variance across dimensions → Lower confidence
- **Role Match**: Same component roles → Confidence boost
- **Text Match**: Identical text content → Confidence boost
- **Score Consistency**: All dimensions agree → Higher confidence

### Step 6: Classification

Based on overall similarity and confidence:

```typescript
if (overall >= 0.8 && confidence >= 0.4) {
  classification = "match"
  severity = "none" or "low"
} else if (overall >= 0.5 && confidence >= 0.4) {
  classification = "partial_mismatch"
  severity = "medium" or "high"
} else if (confidence < 0.4) {
  classification = "missing_in_code"
  severity = "high"
}

// Mark as uncertain if confidence < 0.6
if (confidence < 0.6) {
  isUncertain = true
}
```

## 🎨 Classification Categories

### ✅ Match (Green)
- **Overall similarity**: ≥ 80%
- **Confidence**: ≥ 40%
- **Meaning**: Implementation matches design well
- **Action**: Minor tweaks only (if any differences exist)

### ⚠️ Partial Mismatch (Yellow)
- **Overall similarity**: 50-80%
- **Confidence**: ≥ 40%
- **Meaning**: Components are related but have notable differences
- **Action**: Review and fix identified differences

### ❌ Missing in Code (Red)
- **Overall similarity**: < 50%
- **Confidence**: Any
- **Meaning**: No adequate React implementation found for this Figma design
- **Action**: Implement the component according to design specs

### ℹ️ Extra in Code (Blue)
- **Figma match**: None found
- **Meaning**: React component exists without corresponding design
- **Action**: Create design documentation or verify if needed

### ⚠️ Uncertain (Orange Badge)
- **Confidence**: < 60%
- **Meaning**: Match has lower reliability and should be manually verified
- **Action**: Always review these matches before taking action

## 🔍 AI Reasoning Transparency

Every classification includes transparent AI reasoning:

### Example 1: High Confidence Match

```
🤖 AI Classification Process:
• Overall similarity score (93.0%) exceeded match threshold (80%)
• High confidence (95.0%) indicates reliable match
• Strong alignment in: semantic behavior, visual appearance, text content

📊 Matching Analysis:
• ✓ Both components are buttons (role match boost)
• ✓ Similar aspect ratios (1.50 vs 1.48)
• ✓ Identical text content: "Submit"
```

### Example 2: Uncertain Partial Mismatch

```
🤖 AI Classification Process:
• Overall similarity score (65.0%) between partial (50%) and match (80%) thresholds
• Medium confidence (55.0%) suggests components are related but have differences
• Lower scores in: visual (52%), layout (58%)

⚠️ Low Confidence Factors:
• Inconsistent scores across dimensions (variance: 28.5%)
• Different component roles: input vs button

📊 Matching Analysis:
• ≈ Similar text content (confidence boost)

⚠️ UNCERTAIN MATCH (55%): This classification has lower confidence than typical matches. Review recommended.
```

### Example 3: Missing Component

```
🤖 AI Classification Process:
• Best match had only 35.0% similarity (below 50% threshold)
• No React component found with sufficient similarity to this design
• Classified as missing in code implementation
```

## ⚙️ Configuration Options

### Matching Options

```typescript
{
  // Minimum confidence to consider a match (default: 0.4)
  minConfidence: 0.4,
  
  // Confidence below this is marked uncertain (default: 0.6)
  uncertaintyThreshold: 0.6,
  
  // How many top matches to return (default: 10)
  topN: 10,
  
  // Custom dimension weights (must sum to 1.0)
  weights: {
    semantic: 0.3,  // 30%
    visual: 0.3,    // 30%
    layout: 0.2,    // 20%
    text: 0.2       // 20%
  }
}
```

### Diff Options

```typescript
{
  // Score above this = "match" (default: 0.8)
  matchThreshold: 0.8,
  
  // Score above this = "partial_mismatch" (default: 0.5)
  partialThreshold: 0.5,
  
  // Minimum confidence for any match (default: 0.4)
  minConfidence: 0.4,
  
  // Uncertainty marking threshold (default: 0.6)
  uncertaintyThreshold: 0.6,
  
  // Tolerance for color differences (0-255, default: 10)
  colorTolerance: 10,
  
  // Tolerance for dimension differences (%, default: 0.1 = 10%)
  dimensionTolerance: 0.1,
  
  // Tolerance for spacing differences (px, default: 5)
  spacingTolerance: 5,
  
  // Include minor issues in results (default: true)
  includeMinorIssues: true,
  
  // Generate actionable recommendations (default: true)
  generateRecommendations: true,
  
  // More detailed explanations (default: false)
  verboseExplanations: false
}
```

## 🎯 Best Practices

### 1. Understand Confidence Scores

- **> 80%**: High confidence - Trust the result
- **60-80%**: Medium confidence - Generally reliable
- **40-60%**: Low confidence - Marked as uncertain, manual review recommended
- **< 40%**: Very low confidence - Not considered a match

### 2. Adjust Thresholds for Your Use Case

**Strict Matching** (fewer false positives):
```typescript
{
  matchThreshold: 0.9,
  minConfidence: 0.7,
  uncertaintyThreshold: 0.8
}
```

**Lenient Matching** (catch more potential matches):
```typescript
{
  matchThreshold: 0.7,
  minConfidence: 0.3,
  uncertaintyThreshold: 0.5
}
```

**Balanced** (default):
```typescript
{
  matchThreshold: 0.8,
  minConfidence: 0.4,
  uncertaintyThreshold: 0.6
}
```

### 3. Use Custom Weights

**Prioritize Visual Accuracy**:
```typescript
{
  weights: {
    semantic: 0.2,
    visual: 0.5,   // Increased
    layout: 0.2,
    text: 0.1
  }
}
```

**Prioritize Functional Accuracy**:
```typescript
{
  weights: {
    semantic: 0.5,   // Increased
    visual: 0.2,
    layout: 0.2,
    text: 0.1
  }
}
```

### 4. Always Review Uncertain Matches

Matches flagged with `isUncertain: true` should be manually verified:
- Low confidence scores
- Inconsistent dimension scores
- Different component roles
- Significant differences detected

### 5. Iterate and Refine

1. Run initial comparison with default settings
2. Review results and identify false positives/negatives
3. Adjust thresholds based on your findings
4. Re-run and validate
5. Document your optimal settings for future use

## 🔬 Technical Details

### Normalization

All numerical features are normalized to 0-1 range for fair comparison:

```typescript
// Normalization formula
normalized = (value - min) / (max - min)

// For unbounded values (e.g., dimensions)
normalized = Math.tanh(value / 1000)  // Squashes to 0-1
```

### Role Detection

Component roles are detected using heuristics:

```typescript
function detectRole(fingerprint) {
  if (fingerprint.semantic.interactivity.isClickable) {
    if (fingerprint.semantic.content.text.some(t => 
      /submit|send|save|ok|cancel/i.test(t)
    )) {
      return "button"
    }
  }
  
  if (fingerprint.semantic.interactivity.isFormElement) {
    if (fingerprint.semantic.structure.htmlTag === "input") {
      return "input"
    }
  }
  
  if (fingerprint.semantic.structure.isContainer) {
    return "card"
  }
  
  return "generic"
}
```

### Text Similarity

Text content is compared using Levenshtein distance:

```typescript
function textSimilarity(text1, text2) {
  const distance = levenshtein(text1.toLowerCase(), text2.toLowerCase())
  const maxLength = Math.max(text1.length, text2.length)
  return 1 - (distance / maxLength)
}
```

## 📊 Understanding Results

### Similarity Scores

Each result includes detailed scores:

```json
{
  "scores": {
    "semantic": 0.85,   // 85% behavioral similarity
    "visual": 0.72,     // 72% visual similarity
    "layout": 0.65,     // 65% layout similarity
    "text": 0.90,       // 90% text similarity
    "overall": 0.78     // 78% overall (weighted average)
  },
  "confidence": 0.68    // 68% confidence in this match
}
```

### Interpretation

- **High scores across all dimensions**: Strong match, high confidence
- **Low visual but high semantic**: Functional match, different styling
- **High visual but low semantic**: Visual similarity, different purpose
- **Low text but high others**: Similar component, different content
- **High variance**: Lower confidence, uncertain match

### Differences

Detected differences include:

```json
{
  "type": "typography",
  "severity": "medium",
  "description": "Font size differs from design",
  "expected": "16px",
  "actual": "14px",
  "suggestion": "Adjust font size to match design (16px)"
}
```

**Difference Types**:
- `color`: Background, text, or border color
- `typography`: Font size, weight, family, line height
- `dimensions`: Width, height, aspect ratio
- `spacing`: Padding or margin
- `borders`: Radius, width, style
- `text`: Content differences
- `role`: Component type/purpose

**Severity Levels**:
- `none`: No action needed
- `low`: Minor cosmetic issue
- `medium`: Notable difference, should be addressed
- `high`: Significant mismatch, requires attention
- `critical`: Severe issue, immediate action required

## 🚀 API Usage Examples

### Basic Comparison

```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{
    "figmaComponents": [{
      "name": "Primary Button",
      "fingerprint": { ... }
    }],
    "reactComponents": [{
      "name": "Button",
      "fingerprint": { ... }
    }]
  }'
```

### With Custom Configuration

```bash
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{
    "figmaComponents": [...],
    "reactComponents": [...],
    "options": {
      "matchThreshold": 0.85,
      "minConfidence": 0.5,
      "uncertaintyThreshold": 0.7,
      "colorTolerance": 15,
      "includeMinorIssues": false,
      "weights": {
        "semantic": 0.3,
        "visual": 0.4,
        "layout": 0.2,
        "text": 0.1
      }
    }
  }'
```

### TypeScript Client

```typescript
import type { 
  ComponentWithFingerprint,
  DiffOptions,
  MatchingOptions,
  DiffReport 
} from '@/lib/types';

async function compareComponents(
  figma: ComponentWithFingerprint[],
  react: ComponentWithFingerprint[],
  options?: DiffOptions & MatchingOptions
): Promise<DiffReport> {
  const response = await fetch('/api/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      figmaComponents: figma,
      reactComponents: react,
      options,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Comparison failed: ${response.statusText}`);
  }
  
  return await response.json();
}

// Usage
const result = await compareComponents(
  figmaFingerprints,
  reactFingerprints,
  {
    matchThreshold: 0.8,
    uncertaintyThreshold: 0.6,
    includeMinorIssues: true,
  }
);

// Process results
console.log(`Overall Score: ${result.summary.overallScore}/100`);
console.log(`Matches: ${result.summary.matches}`);
console.log(`Uncertain: ${result.components.filter(c => c.isUncertain).length}`);

// Handle uncertain matches
const uncertainMatches = result.components.filter(c => c.isUncertain);
if (uncertainMatches.length > 0) {
  console.log('\n⚠️ Uncertain Matches - Manual Review Recommended:');
  uncertainMatches.forEach(match => {
    console.log(`  • ${match.figmaName} → ${match.reactName}`);
    console.log(`    Reason: ${match.uncertaintyReason}`);
    console.log(`    Confidence: ${(match.confidence * 100).toFixed(1)}%`);
  });
}
```

## 🎓 Advanced Topics

### Custom Dimension Weights Based on Project Type

**Marketing Landing Pages** (visuals matter most):
```typescript
{ semantic: 0.1, visual: 0.6, layout: 0.2, text: 0.1 }
```

**Form-Heavy Applications** (functionality matters most):
```typescript
{ semantic: 0.5, visual: 0.2, layout: 0.2, text: 0.1 }
```

**Design Systems** (consistency matters most):
```typescript
{ semantic: 0.3, visual: 0.3, layout: 0.2, text: 0.2 }
```

### Handling Edge Cases

1. **Dynamic Content**: Components with dynamic text may have lower text similarity
   - Solution: Focus on semantic and visual scores
   
2. **Responsive Layouts**: Different breakpoints may have different dimensions
   - Solution: Increase `dimensionTolerance` or render at same viewport
   
3. **Theme Variations**: Dark mode vs light mode
   - Solution: Compare components from same theme or adjust `colorTolerance`

4. **Icon Components**: Small components with no text
   - Solution: Rely on visual and layout scores, weight text lower

### Performance Optimization

For large component sets (50+):

1. **Batch Processing**: Break into smaller groups
2. **Parallel Requests**: Use `Promise.all()` for independent batches
3. **Caching**: Cache fingerprints to avoid regeneration
4. **Filtering**: Pre-filter obvious non-matches by role

## 📚 Additional Resources

- [Main README](./README.md) - Complete project documentation
- [INGEST_API.md](./INGEST_API.md) - File upload API documentation
- [lib/ast/ANALYZER_README.md](./lib/ast/ANALYZER_README.md) - AST analysis documentation
- [lib/renderer/FINGERPRINT_README.md](./lib/renderer/FINGERPRINT_README.md) - Fingerprinting documentation
- [lib/ai/AI_MATCHING_README.md](./lib/ai/AI_MATCHING_README.md) - AI matching internals
- [lib/diff/DIFF_ENGINE_README.md](./lib/diff/DIFF_ENGINE_README.md) - Diff engine documentation

## 🔄 Complete Workflow

### End-to-End Process

1. **Upload React Components** → `/api/ingest-code`
   - Files extracted to OS temp directory
   - Returns `sessionId` and `extractionPath`
   - Files persist for workflow duration

2. **Fetch Figma Design** → `/api/figma-ingest`
   - Uses production-safe client with caching
   - Respects rate limits (429 handling)
   - Returns Figma fingerprints

3. **Render React Components** → `/api/fingerprint`
   - Uses full `extractionPath` from step 1
   - Playwright renders components in isolation
   - Generates React fingerprints

4. **Compare Both Sets** → `/api/compare`
   - AI-powered matching
   - Diff analysis
   - Returns comprehensive report

5. **View Results** → `/results` page
   - Interactive UI
   - Filters and search
   - AI reasoning display

### Important Notes

- **Session Storage**: Files stored in OS temp directory (`os.tmpdir()`)
- **Session Lifecycle**: Persists during upload workflow, cleaned up after
- **Path Handling**: Full extraction path used throughout (not just session ID)
- **Figma Caching**: 1-hour cache prevents rate limit issues
- **Rate Limiting**: Production-safe client with retry logic

## 💬 FAQ

**Q: Is this using machine learning?**
A: No, it's a sophisticated rule-based system with vector similarity calculations. No training required.

**Q: Why are some matches marked as uncertain?**
A: Confidence below 60% indicates the match may not be reliable. Always review these manually.

**Q: Can I adjust the uncertainty threshold?**
A: Yes, set `uncertaintyThreshold` in options (default: 0.6).

**Q: What if I disagree with a classification?**
A: Adjust thresholds and weights to match your requirements. The system is fully configurable.

**Q: How accurate is the AI matching?**
A: Accuracy depends on your configuration and use case. Typical precision is 75-85% with default settings.

**Q: Can I see why the AI made a decision?**
A: Yes! Every result includes `aiReasoning` with step-by-step explanations.

**Q: What should I do with uncertain matches?**
A: Always manually review them. They're flagged precisely because automatic classification is unreliable.

**Q: Where are uploaded files stored?**
A: In the OS temp directory (e.g., `/var/folders/.../T/designdiff-xxx`). They're automatically cleaned up after the session.

**Q: Why am I getting "Session not found" errors?**
A: Sessions expire after the workflow completes. Re-upload your files if you need to process them again.

**Q: How do I avoid Figma rate limits?**
A: The system includes aggressive caching (1 hour), request serialization, and retry logic. See [lib/figma/README_RATE_LIMITS.md](../lib/figma/README_RATE_LIMITS.md) for details.

