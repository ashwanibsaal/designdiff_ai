# DesignDiff AI

A production-grade Next.js application for AI-powered design diffing and analysis.

## 🚀 Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Linting**: ESLint 9
- **Runtime**: Node.js 20
- **Containerization**: Docker & Docker Compose

## 📁 Project Structure

```
designdiff_ai/
├── app/                 # Next.js App Router directory
│   ├── api/            # API routes
│   │   └── health/     # Health check endpoint
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Home page
│   └── globals.css     # Global styles
├── lib/                # Core business logic
│   ├── ai/            # AI integration modules
│   ├── ast/           # Abstract Syntax Tree processing
│   ├── diff/          # Diff computation logic
│   ├── figma/         # Figma API integration
│   └── renderer/      # Rendering utilities
├── public/            # Static assets
├── .env.example       # Environment variables template
├── .env.local         # Local environment variables (gitignored)
├── Dockerfile         # Production Docker configuration
├── Dockerfile.dev     # Development Docker configuration
├── docker-compose.yml # Production Docker Compose
└── docker-compose.dev.yml # Development Docker Compose
```

## 🛠️ Getting Started

### Prerequisites

- Node.js 20 or later
- npm (comes with Node.js)
- Docker & Docker Compose (optional, for containerized development)

### Local Development Setup

1. **Clone and install dependencies**:
```bash
npm install
```

2. **Install Playwright browsers** (required for component rendering):
```bash
npx playwright install chromium
```

3. **Set up environment variables**:
```bash
cp .env.example .env.local
# Edit .env.local with your actual API keys and configuration
```

**Required environment variables:**
```bash
# Figma API access token (get from https://www.figma.com/settings)
FIGMA_API_TOKEN=figd_your_figma_personal_access_token
```

4. **Run the development server**:
```bash
npm run dev
```

5. **Open your browser**:
Visit [http://localhost:3000](http://localhost:3000)

### Quick Setup with Make

If you have `make` installed:
```bash
make setup    # Set up environment and install dependencies
make dev      # Start development server
make help     # See all available commands
```

## 🐳 Docker Setup

### Development with Docker

```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up

# Or using npm scripts
npm run docker:dev
```

### Production with Docker

```bash
# Build and start production containers
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

For detailed Docker instructions, see [DOCKER.md](./DOCKER.md)

## 🔧 Environment Variables

Key environment variables (see `.env.example` for complete list):

```bash
# App Configuration
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Figma API
FIGMA_API_TOKEN=figd_your_figma_personal_access_token
# Get your token from: https://www.figma.com/settings

# AI Configuration
AI_API_KEY=your_ai_api_key
AI_MODEL=gpt-4
AI_API_URL=https://api.openai.com/v1

# Database & Caching
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
```

## 📝 Available Scripts

### Development
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint errors
npm run type-check   # Type check with TypeScript
npm run format       # Format code with Prettier
```

## 🎯 Features

### File Ingestion API

Upload and process React code files:

```bash
# Upload a ZIP file
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@project.zip"

# Or visit the web interface
open http://localhost:3000/upload
```

Features:
- ✅ ZIP file extraction
- ✅ Multi-file uploads
- ✅ Automatic filtering (ignores node_modules, build artifacts)
- ✅ File statistics and analysis
- ✅ Session-based file management
- ✅ TypeScript support

See [INGEST_API.md](./INGEST_API.md) for complete documentation.

### React Component Analysis

Analyze React components with full AST parsing:

```typescript
import { analyzeReactComponent } from '@/lib/ast';

const analysis = analyzeReactComponent(sourceCode);

console.log(analysis.name);        // Component name
console.log(analysis.props);       // Props with types
console.log(analysis.jsxTree);     // JSX structure
console.log(analysis.imports);     // Import statements
console.log(analysis.hooks);       // React hooks used
```

Features:
- ✅ Function & arrow component detection
- ✅ Props extraction with TypeScript types
- ✅ JSX tree normalization
- ✅ Import & export tracking
- ✅ React hooks detection
- ✅ Class component support

See [lib/ast/ANALYZER_README.md](./lib/ast/ANALYZER_README.md) for complete documentation.

### Prop Inference System

Automatically generate mock props for React components:

```typescript
import { analyzeReactComponent, inferProps } from '@/lib/ast';

const analysis = analyzeReactComponent(sourceCode);
const result = inferProps(analysis);

console.log(result.props);
// {
//   label: { value: 'Button', type: 'string', confidence: 'high' },
//   onClick: { value: [Function], type: 'Function', confidence: 'high' }
// }
```

Features:
- ✅ Type-based mock value generation
- ✅ Semantic-aware realistic values
- ✅ Primitive & complex type support
- ✅ Default value detection
- ✅ Deterministic generation (seeded)
- ✅ Prop validation

See [lib/ast/PROP_INFERENCE_README.md](./lib/ast/PROP_INFERENCE_README.md) for complete documentation.

### Dependency Stubbing

Automatically stub unresolved imports to prevent runtime crashes:

```typescript
import { analyzeDependencies, generateStubRegistry } from '@/lib/ast';

const components = [analysis1, analysis2];
const files = ['src/App.tsx', 'src/Button.tsx'];

const deps = analyzeDependencies(components, files);
// Detects unresolved imports and generates stubs

const stubCode = generateStubRegistry(deps.stubs);
// Generates: export const StubButton = ({ children, ...props }) => ...
```

Features:
- ✅ Automatic unresolved import detection
- ✅ Mock component generation
- ✅ Props & children preservation
- ✅ Error boundary for safe rendering
- ✅ Debug logging support

See [lib/ast/DEPENDENCY_STUBBING_README.md](./lib/ast/DEPENDENCY_STUBBING_README.md) for complete documentation.

### Synthetic Rendering Pipeline

Render React components in isolation with automatic provider wrapping:

```typescript
import { renderReactComponent } from '@/lib/renderer';

const result = await renderReactComponent({
  filePath: '/path/to/component.tsx',
  componentName: 'Button',
  renderOptions: {
    width: 1280,
    height: 720,
    captureScreenshot: true,
    captureStyles: true,
  },
});

console.log(result.screenshot); // Base64 PNG
console.log(result.dom);        // DOM with computed styles
console.log(result.boundingBox); // Position & dimensions
```

API Endpoint:

```bash
# Render a specific component
curl -X POST http://localhost:3000/api/render-component \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "/tmp/session-abc123",
    "filePath": "src/Button.tsx",
    "componentName": "Button"
  }'

# Render all components in session
curl -X POST http://localhost:3000/api/render-component \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "/tmp/session-abc123",
    "renderAll": true
  }'
```

Features:
- ✅ Automatic mock provider injection (based on hooks)
- ✅ Mock prop generation
- ✅ Dependency stubbing
- ✅ Screenshot capture (PNG, base64)
- ✅ Computed styles extraction
- ✅ Bounding box calculation
- ✅ DOM structure capture
- ✅ Playwright-powered headless rendering
- ✅ Batch rendering support
- ✅ Custom viewport sizes

See [lib/renderer/RENDERER_README.md](./lib/renderer/RENDERER_README.md) for complete documentation.

### Component Fingerprinting

Generate unique visual and semantic fingerprints for React components:

```typescript
import { generateFingerprint, compareFingerprints } from '@/lib/renderer';

// Generate fingerprint
const fingerprint = generateFingerprint(renderResult, 'Button');

console.log(fingerprint.hash);                    // Unique hash
console.log(fingerprint.semantic.role);           // "button"
console.log(fingerprint.visual.colors.primary);   // Top 5 colors
console.log(fingerprint.visual.complexity.complexityScore); // 0-100

// Compare two components
const comparison = compareFingerprints(fp1, fp2);
console.log(`Similarity: ${comparison.score}%`);  // 85%
```

API Endpoint:

```bash
# Generate fingerprint for component
curl -X POST http://localhost:3000/api/fingerprint \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "/tmp/session-abc123",
    "filePath": "src/Button.tsx",
    "componentName": "Button"
  }'

# Compare two components
curl -X POST http://localhost:3000/api/fingerprint \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "/tmp/session-abc123",
    "filePath": "src/Button.tsx",
    "compare": true,
    "compareWith": "src/ButtonV2.tsx"
  }'
```

**Visual Features Extracted:**
- ✅ Color palette (background, text, border)
- ✅ Typography (font sizes, families, weights)
- ✅ Borders & shape (radius, width, style)
- ✅ Layout & dimensions (width, height, spacing)
- ✅ Visual complexity score (0-100)

**Semantic Features Extracted:**
- ✅ Component role classification (button, input, card, etc.)
- ✅ Text content extraction
- ✅ Interactivity detection
- ✅ Structural analysis
- ✅ Pattern detection

**Comparison Features:**
- ✅ Visual similarity (0-100%)
- ✅ Semantic similarity (0-100%)
- ✅ Overall similarity score
- ✅ Difference detection
- ✅ Vector representation for ML

See [lib/renderer/FINGERPRINT_README.md](./lib/renderer/FINGERPRINT_README.md) for complete documentation.

### Figma File Ingestion

Fetch Figma designs and convert them to fingerprints for design-code comparison:

```typescript
import {
  fetchFigmaFile,
  extractFigmaFeatures,
  filterMeaningfulNodes,
  generateFigmaFingerprints,
} from '@/lib/figma';

// Fetch from Figma API
const figmaFile = await fetchFigmaFile('ABC123', 'figd_token');

// Extract features
const features = extractFigmaFeatures(figmaFile.document);
const meaningful = filterMeaningfulNodes(features);

// Generate fingerprints
const fingerprints = generateFigmaFingerprints(meaningful);

// Compare with React components
const comparison = compareFingerprints(figmaFingerprint, reactFingerprint);
console.log(`Design matches code: ${comparison.score}%`);
```

API Endpoint:

```bash
# Ingest Figma file
curl -X POST http://localhost:3000/api/figma-ingest \
  -H "Content-Type: application/json" \
  -d '{
    "figmaUrl": "https://www.figma.com/file/ABC123/My-Design",
    "generateFingerprints": true
  }'
```

**Extracted Features:**
- ✅ Colors (background, text, border)
- ✅ Typography (font families, sizes, weights)
- ✅ Layout intent (auto-layout, spacing)
- ✅ Text content
- ✅ Component role detection
- ✅ Smart filtering (ignores decorative elements)

**Capabilities:**
- Fetch files via Figma REST API
- Extract visual features from all nodes
- Filter meaningful UI components
- Generate fingerprints compatible with React components
- Compare designs with code implementations
- Detect design-code drift

See [lib/figma/FIGMA_README.md](./lib/figma/FIGMA_README.md) for complete documentation.

### AI-Based Similarity Matching

Compare Figma and React components using intelligent AI-powered matching:

```typescript
import { findMatches, compareComponents } from '@/lib/ai';

// Find best matches between Figma and React components
const result = findMatches(
  [{ name: 'Figma Button', fingerprint: figmaFingerprint }],
  [{ name: 'React Button', fingerprint: reactFingerprint }],
  {
    minConfidence: 0.5,
    topN: 10,
    weights: {
      semantic: 0.3,  // Component role/behavior
      visual: 0.3,    // Colors/typography
      layout: 0.2,    // Dimensions/spacing
      text: 0.2,      // Text content
    },
  }
);

console.log(result.matches);        // Best matches with scores
console.log(result.summary);        // Statistics
console.log(result.unmatched);      // Components with no match
```

API Endpoint:

```bash
# Find matches between component sets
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

# Find best match for single component
curl -X POST http://localhost:3000/api/match-components \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "findBestMatch",
    "component": { "name": "Button", "fingerprint": {...} },
    "candidates": [
      { "name": "CustomButton", "fingerprint": {...} }
    ]
  }'

# Compare two specific components
curl -X POST http://localhost:3000/api/match-components \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "compareTwo",
    "figmaComponent": { "name": "Button", "fingerprint": {...} },
    "reactComponent": { "name": "CustomButton", "fingerprint": {...} }
  }'
```

**Features:**
- ✅ Multi-dimensional similarity analysis
  - Semantic: Component roles and behavior
  - Visual: Colors, typography, borders
  - Layout: Dimensions, spacing, positioning
  - Text: Content and patterns
- ✅ Confidence scoring for each match
- ✅ Customizable dimension weights
- ✅ Best match recommendations
- ✅ Bulk comparison support
- ✅ Human-readable explanations

**Similarity Scores:**
Each match includes:
- `semantic`: 0-1 score for role/behavior similarity
- `visual`: 0-1 score for visual appearance similarity
- `layout`: 0-1 score for dimensions/spacing similarity
- `text`: 0-1 score for text content similarity
- `overall`: 0-1 weighted average score
- `confidence`: 0-1 confidence in the match

**Match Results:**
```typescript
{
  matches: [
    {
      figmaComponent: { name: 'Button', fingerprint: {...} },
      reactComponent: { name: 'CustomButton', fingerprint: {...} },
      scores: {
        semantic: 0.92,
        visual: 0.85,
        layout: 0.78,
        text: 0.95,
        overall: 0.88
      },
      confidence: 0.91,
      rank: 1,
      explanation: [
        "High confidence match - strong similarity across all dimensions",
        "Both are button components",
        "Strong visual match - similar colors and styling",
        "Text content is similar: \"Submit\" ≈ \"Submit Form\""
      ]
    }
  ],
  summary: {
    totalComparisons: 100,
    matchesFound: 15,
    avgConfidence: 0.74,
    highConfidenceMatches: 5,   // > 0.8
    mediumConfidenceMatches: 7, // 0.6-0.8
    lowConfidenceMatches: 3     // < 0.6
  },
  unmatched: {
    figma: ['Icon', 'Logo'],
    react: ['Tooltip', 'Modal']
  }
}
```

**Embedding System:**
- 64-dimensional vector representation per component
- Semantic features (11D): roles, interactivity, structure
- Visual features (15D): colors, typography, borders
- Layout features (9D): dimensions, spacing, layout type
- Text features (10D): content patterns and statistics
- Cosine similarity for matching
- Weighted combination for overall score

**Use Cases:**
- Verify design implementation accuracy
- Find which React components match Figma designs
- Identify design-code drift
- Automate design QA process
- Match components across design systems

See [lib/ai/AI_MATCHING_README.md](./lib/ai/AI_MATCHING_README.md) for complete documentation.

### Diff Engine

Automatically compare designs with implementations and get actionable insights:

```typescript
import { generateDiffReport, compareComponents } from '@/lib/diff';

// Generate comprehensive diff report
const report = generateDiffReport(
  [{ name: 'Figma Button', fingerprint: figmaFp }],
  [{ name: 'React Button', fingerprint: reactFp }],
  {
    matchThreshold: 0.8,
    includeMinorIssues: true,
    generateRecommendations: true,
  }
);

console.log(report.overallSummary);
console.log(`Overall Score: ${report.summary.overallScore}/100`);
console.log(`Matches: ${report.summary.matches}`);
console.log(`Missing: ${report.summary.missingInCode}`);

// Compare two specific components
const diff = compareComponents(
  { name: 'Figma Button', fingerprint: figmaFp },
  { name: 'React Button', fingerprint: reactFp }
);

console.log(diff.classification);     // 'match' | 'partial_mismatch' | etc.
console.log(diff.summary);            // Plain language summary
console.log(diff.differences);        // Detected differences
console.log(diff.recommendations);    // How to fix
```

API Endpoint:

```bash
# Full diff report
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

# Compare two components
curl -X POST http://localhost:3000/api/diff \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "compare_two",
    "figmaComponent": { "name": "Button", "fingerprint": {...} },
    "reactComponent": { "name": "CustomButton", "fingerprint": {...} }
  }'
```

**Classifications:**
- ✅ **Match**: High similarity - implementation matches design
- ⚠️ **Partial Mismatch**: Medium similarity - some differences exist
- ❌ **Missing in Code**: Figma component not implemented
- ℹ️ **Extra in Code**: React component with no design

**Detected Differences:**
- Colors (background, text, borders)
- Typography (font size, weight, line height)
- Dimensions (width, height, aspect ratio)
- Spacing (padding, margin)
- Borders (radius, width, style)
- Text content
- Component roles and behavior

**Report Features:**
- Plain language summaries and explanations
- Confidence scores (0-1) for each result
- Severity levels (none, low, medium, high, critical)
- Actionable recommendations prioritized by severity
- Overall implementation quality score (0-100)
- Critical issues requiring immediate attention

**Example Result:**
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
      type: 'color',
      severity: 'low',
      description: 'Background color differs slightly',
      expected: '#007AFF',
      actual: '#0077FF',
      suggestion: 'Update background color to match design (#007AFF)'
    }
  ],
  recommendations: [
    '🔴 High Priority:',
    '  • Adjust font size to match design (16px)',
    '🟢 Low Priority:',
    '  • Update background color to match design (#007AFF)'
  ]
}
```

**Overall Report:**
```typescript
{
  summary: {
    totalFigmaComponents: 10,
    totalReactComponents: 12,
    matches: 7,              // 70% match rate
    partialMismatches: 2,
    missingInCode: 1,
    extraInCode: 2,
    overallScore: 78.5,      // 0-100 scale
    avgConfidence: 0.82
  },
  overallSummary: '📊 Components Analyzed: Design (10), Code (12)\n...',
  criticalIssues: [...],     // High-severity issues
  prioritizedRecommendations: {
    critical: [...],
    high: [...],
    medium: [...],
    low: [...]
  }
}
```

**Use Cases:**
- Verify design implementation accuracy
- Identify design-code drift over time
- Automate design QA process
- Generate design-code alignment reports
- Prioritize components that need updates
- Track implementation quality metrics

See [lib/diff/DIFF_ENGINE_README.md](./lib/diff/DIFF_ENGINE_README.md) for complete documentation.

### Unified Compare API

Single endpoint for complete design-code comparison:

```bash
# Compare Figma and React components
curl -X POST http://localhost:3000/api/compare \
  -H "Content-Type: application/json" \
  -d '{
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
```

**Response Structure:**
```typescript
{
  success: true,
  
  // Summary counts
  summary: {
    totalFigmaComponents: 10,
    totalReactComponents: 12,
    matches: 7,
    partialMismatches: 2,
    missingInCode: 1,
    extraInCode: 2,
    overallScore: 78.5,        // 0-100
    avgConfidence: 0.82,        // 0-1
    matchRate: 70.0             // Percentage
  },
  
  // Per-component details
  components: [
    {
      figmaName: "Button",
      reactName: "CustomButton",
      classification: "partial_mismatch",
      confidence: 0.68,
      severity: "medium",
      scores: {
        semantic: 0.85,
        visual: 0.72,
        layout: 0.65,
        text: 0.90,
        overall: 0.78
      },
      differences: [
        {
          type: "typography",
          severity: "medium",
          description: "Font size differs from design",
          expected: "16px",
          actual: "14px",
          suggestion: "Adjust font size to match design (16px)"
        }
      ],
      summary: "⚠️ CustomButton partially matches...",
      explanation: [...],
      recommendations: [...]
    }
  ],
  
  // Critical issues
  criticalIssues: [...],
  
  // Prioritized recommendations
  recommendations: {
    critical: [],
    high: ["Implement missing IconButton"],
    medium: ["Adjust padding in CustomButton"],
    low: ["Update text in Footer"]
  },
  
  // Overall assessment
  overallSummary: "📊 Components Analyzed: Design (10), Code (12)...",
  
  // Metadata
  metadata: {
    duration: 1250,
    timestamp: "2026-01-17T10:30:00.000Z",
    version: "1.0.0"
  }
}
```

**Features:**
- ✅ AI-powered component matching
- ✅ Comprehensive diff analysis
- ✅ Smart classification (match, partial, missing, extra)
- ✅ Confidence scoring for each result
- ✅ Detailed difference detection
- ✅ Plain language explanations
- ✅ Actionable recommendations
- ✅ Overall quality score (0-100)
- ✅ Critical issues highlighting

**Complete Workflow:**
```typescript
// 1. Upload React code
const reactUpload = await fetch('/api/ingest-code', {
  method: 'POST',
  body: formData,
});
const { sessionId } = await reactUpload.json();

// 2. Generate React fingerprints
const reactFps = await fetch('/api/fingerprint', {
  method: 'POST',
  body: JSON.stringify({ sessionId, renderAll: true }),
});
const { fingerprints: reactFingerprints } = await reactFps.json();

// 3. Get Figma fingerprints
const figmaResult = await fetch('/api/figma-ingest', {
  method: 'POST',
  body: JSON.stringify({ figmaUrl: 'https://...' }),
});
const { fingerprints: figmaFingerprints } = await figmaResult.json();

// 4. Compare everything
const comparison = await fetch('/api/compare', {
  method: 'POST',
  body: JSON.stringify({
    figmaComponents: figmaFingerprints,
    reactComponents: reactFingerprints,
    options: {
      matchThreshold: 0.8,
      includeMinorIssues: true,
    },
  }),
});

const result = await comparison.json();

// 5. Display results
console.log(`Match Rate: ${result.summary.matchRate}%`);
console.log(`Overall Score: ${result.summary.overallScore}/100`);
console.log(`\nMatches: ${result.summary.matches}`);
console.log(`Partial Mismatches: ${result.summary.partialMismatches}`);
console.log(`Missing in Code: ${result.summary.missingInCode}`);
console.log(`Extra in Code: ${result.summary.extraInCode}`);

// Show critical issues
if (result.criticalIssues.length > 0) {
  console.log('\n🔴 Critical Issues:');
  result.criticalIssues.forEach(issue => {
    console.log(`  • ${issue.summary}`);
  });
}

// Show all components
result.components.forEach(comp => {
  console.log(`\n${comp.classification}: ${comp.reactName || comp.figmaName}`);
  console.log(`Confidence: ${(comp.confidence * 100).toFixed(1)}%`);
  if (comp.differences.length > 0) {
    console.log('Differences:');
    comp.differences.forEach(diff => {
      console.log(`  - ${diff.description}`);
    });
  }
});
```

### Comprehensive Console Logging

All API endpoints now include detailed console logging:

```
🚀 [File Upload API] Started file upload request
📦 Received 5 file(s)
  1. App.tsx (text/plain, 1234 bytes)
🔍 Validating file types...
✅ All files have valid types
📂 Processing uploaded files...
✅ Files extracted to: /tmp/designdiff-abc123
📊 Total files found: 5
📈 Statistics by extension:
  .tsx: 3 files (4.52 KB)
✅ [File Upload API] Success!
📤 Response data: { ... }
```

Logged operations:
- File uploads and validation
- Component analysis and parsing
- Prop inference and generation
- Dependency resolution
- Component rendering and capture
- Full JSON responses

### Docker
```bash
npm run docker:dev   # Start development with Docker
npm run docker:prod  # Start production with Docker
npm run docker:build # Build Docker images
npm run docker:down  # Stop Docker containers
npm run docker:logs  # View Docker logs
```

### Health Check
```bash
npm run health       # Check application health
```

### Results Viewer UI

Interactive web interface for viewing comparison results:

**Features:**
- ✅ Side-by-side comparison view (Figma | React)
- ✅ Color-coded component cards (green, yellow, red, blue)
- ✅ Real-time filtering (mismatches, confidence threshold)
- ✅ Interactive detail modal with full information
- ✅ Summary statistics dashboard
- ✅ Overall quality score (0-100)
- ✅ Uncertainty warnings and badges
- ✅ AI reasoning transparency
- ✅ Responsive design (mobile, tablet, desktop)

**Access:**
- Web UI: `http://localhost:3000/results`
- Load example data to explore features
- Or integrate with real comparison results

**Filters:**
- Show only mismatches
- Hide uncertain matches
- Confidence threshold slider (0-100%)
- Real-time filtering with results count

**Detail View:**
- Click any component to see details
- Similarity scores with progress bars
- Detected differences with severity
- Expected vs actual values
- Fix suggestions
- AI decision-making process
- Comprehensive explanations

### Robustness & Transparency

**Uncertainty Detection:**
- ✅ Explicit marking of uncertain matches (< 60% confidence)
- ✅ Visual "⚠️ UNCERTAIN" badges in UI
- ✅ Inline uncertainty reasons
- ✅ Filter option to hide uncertain matches
- ✅ No forced matches below confidence threshold

**AI Transparency:**
- ✅ Every result includes AI reasoning
- ✅ Step-by-step decision process visible to users
- ✅ Confidence factor explanations
- ✅ Threshold comparisons
- ✅ Matching analysis details

**Confidence Thresholds:**
- `minConfidence`: 0.4 (40%) - Below this, no match is made
- `uncertaintyThreshold`: 0.6 (60%) - Below this, match is marked uncertain
- `matchThreshold`: 0.8 (80%) - Above this, classified as "match"
- `partialThreshold`: 0.5 (50%) - Above this, classified as "partial_mismatch"

All thresholds are configurable per request via API options.

See [AI_USAGE.md](./AI_USAGE.md) for complete AI transparency documentation.

## 🏗️ Architecture

### Core Modules

- **`lib/ai/`** - AI-powered similarity matching
  - Multi-dimensional embedding generation (64D vectors)
  - Component similarity scoring (semantic, visual, layout, text)
  - Confidence calculation and scoring
  - Match explanation generation
  - Cosine similarity for vector comparison
- **`lib/diff/`** - Diff engine for design-code comparison
  - Smart classification (match, partial_mismatch, missing_in_code, extra_in_code)
  - Detailed difference detection (colors, typography, spacing, etc.)
  - Plain language explanations and summaries
  - Actionable recommendations prioritized by severity
  - Confidence scoring and uncertainty detection
  - AI reasoning transparency
  - Severity levels (none, low, medium, high, critical)
- **`lib/ast/`** - React component AST analysis and parsing
  - Component detection (function, arrow, class)
  - Props extraction with TypeScript types
  - JSX tree normalization
  - Import and hooks analysis
  - Dependency stubbing for unresolved imports
  - Mock prop generation
- **`lib/figma/`** - Figma API integration
  - Production-safe REST API client with rate limiting
  - Server-side caching (1 hour TTL, configurable)
  - 429 rate limit handling with retry logic
  - Request serialization (no parallel calls)
  - Feature extraction from design nodes
  - Smart node filtering (meaningful components only)
  - Fingerprint generation for design nodes
  - Design-code comparison readiness
- **`lib/renderer/`** - Synthetic rendering pipeline
  - Mock provider generation (based on detected hooks)
  - Component wrapping & isolation
  - Playwright-powered headless rendering
  - Screenshot capture (PNG, base64)
  - Computed styles extraction
  - DOM structure extraction with bounding boxes
  - Visual & semantic fingerprinting
  - Component similarity comparison

### Frontend Pages

- **`app/page.tsx`** - Home page with feature cards
- **`app/upload/page.tsx`** - Unified upload interface
  - React code upload (ZIP or individual files)
  - Figma URL input
  - Combined workflow (single page)
  - Progress indicators
  - Real-time status updates
- **`app/results/page.tsx`** - Interactive results viewer
  - Side-by-side comparison
  - Smart filtering and search
  - Detail modal for diffs
  - Uncertainty indicators
  - AI reasoning display

### API Routes

- **`/api/health`** - Health check endpoint for monitoring
- **`/api/ingest-code`** - File upload and code ingestion endpoint
  - POST: Upload ZIP or React files for processing
  - GET: Retrieve file content from sessions
  - DELETE: Cleanup session files
- **`/api/analyze-component`** - React component AST analysis
  - POST: Analyze React components from uploaded files
  - Extracts: component name, props, JSX tree, imports, hooks
- **`/api/infer-props`** - Prop inference and mock generation
  - POST: Generate mock props for React components
  - Returns: Inferred props with types and confidence levels
- **`/api/analyze-dependencies`** - Dependency analysis and stub generation
  - POST: Analyze imports and generate stubs for unresolved dependencies
  - Returns: Resolved/unresolved imports, stub code, error boundary
- **`/api/render-component`** - Synthetic component rendering
  - POST: Render React components in isolation with screenshots
  - DELETE: Close browser and cleanup resources
  - Returns: Screenshot (base64 PNG), computed styles, bounding boxes, DOM structure
- **`/api/fingerprint`** - Component fingerprint generation
  - POST: Generate visual and semantic fingerprints
  - Returns: Unique hash, features, vector representation, similarity scores
- **`/api/figma-ingest`** - Figma file ingestion
  - POST: Fetch and analyze Figma design files (token from env var)
  - Returns: Extracted features, fingerprints, node statistics
- **`/api/match-components`** - AI-based component similarity matching
  - POST: Compare Figma and React components using embeddings
  - Modes: findMatches (bulk), findBestMatch (single), compareTwo (direct)
  - Returns: Match results with similarity scores, confidence, and explanations
- **`/api/diff`** - Diff engine for design-code comparison
  - POST: Generate comprehensive diff reports or compare two components
  - Modes: full_report (all components), compare_two (single comparison)
  - Returns: Classifications, differences, explanations, recommendations, confidence scores
- **`/api/compare`** - ⭐ Unified comparison endpoint (recommended)
  - POST: One-stop endpoint combining AI matching and diff analysis
  - Accepts: React and Figma fingerprints with optional configuration
  - Returns: Structured JSON with summary counts, per-component details, confidence scores, AI reasoning, and recommendations

## 🔍 Code Quality

```bash
# Linting
npm run lint
npm run lint:fix

# Type checking
npm run type-check

# Formatting
npm run format
npm run format:check
```

## 🚢 Deployment

### Docker Deployment

The application is containerized and ready for deployment:

```bash
# Build production image
docker build -t designdiff-ai:latest .

# Run container
docker run -p 3000:3000 --env-file .env.local designdiff-ai:latest
```

### Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Traditional Deployment

```bash
# Build the application
npm run build

# Start production server
npm run start
```

## 📊 Health Monitoring

The application includes a health check endpoint:

```bash
curl http://localhost:3000/api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-17T...",
  "uptime": 123.45,
  "environment": "production"
}
```

## ⚠️ Limitations

### Current Limitations

1. **Rendering Limitations**
   - Components with external API dependencies may not render correctly
   - Third-party component libraries must be included in session files
   - Canvas/WebGL components have limited support
   - Components requiring authentication will use mocked data

2. **AST Analysis**
   - Complex TypeScript generic types may not be fully inferred
   - Dynamic imports are not resolved
   - Components with conditional rendering may have incomplete prop inference

3. **Figma API**
   - Rate limiting applies (~150 requests/minute per token)
   - Production-safe client includes caching and retry logic
   - Only publicly accessible or token-authorized files
   - Complex Figma plugins/extensions not supported
   - Auto-layout features may not be perfectly captured
   - See [lib/figma/README_RATE_LIMITS.md](./lib/figma/README_RATE_LIMITS.md) for details

4. **AI Matching**
   - Similarity scores are heuristic-based, not perfect
   - Unusual component patterns may result in lower confidence
   - Text-heavy components may be weighted differently
   - Custom styling systems may affect visual matching

5. **Performance**
   - Large codebases (>100 components) may take time to process
   - Rendering is sequential, not parallelized
   - Playwright browser instances consume memory
   - Batch operations recommended for large sets
   - Files stored in OS temp directory (cleaned up automatically)
   - Session data persists for the duration of the upload workflow

6. **Browser Compatibility**
   - Rendering uses Chromium only (Playwright default)
   - CSS features specific to other browsers may differ
   - Viewport is fixed (configurable but not automatic)

7. **File Storage**
   - Uploaded files stored in OS temp directory (`os.tmpdir()`)
   - Temporary files cleaned up after session expires
   - No persistent storage of uploaded code
   - Session IDs are unique per upload

### Recommended Best Practices

- **Small Batches**: Process 10-20 components at a time for optimal performance
- **Clean Code**: Ensure components are self-contained and importable
- **Meaningful Names**: Use descriptive component names for better matching
- **Design Consistency**: Keep Figma designs organized and named clearly
- **Review Uncertain Matches**: Always manually verify matches with confidence < 60%
- **Iterative Refinement**: Adjust thresholds based on your specific use case

## 🧪 Local Development Instructions

### Complete Setup

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd designdiff_ai

# 2. Install dependencies
npm install

# 3. Install Playwright browsers (required for rendering)
npx playwright install chromium

# 4. Set up environment variables
cp .env.example .env.local

# Edit .env.local with your configuration:
# - FIGMA_API_TOKEN: Get from https://www.figma.com/settings
# - Other API keys as needed
```

### Environment Configuration

Create `.env.local` with the following:

```bash
# Required for Figma integration
FIGMA_API_TOKEN=figd_your_figma_personal_access_token

# Application
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional: AI/ML services (if using external AI)
AI_API_KEY=your_api_key
AI_MODEL=gpt-4
AI_API_URL=https://api.openai.com/v1
```

### Running Locally

```bash
# Start development server (hot reload)
npm run dev

# In a separate terminal, you can monitor type checking
npm run type-check -- --watch

# Open http://localhost:3000
```

### Testing Features

```bash
# Test file upload
# Visit http://localhost:3000/upload
# Upload a ZIP of React components or individual files

# Test Figma ingestion
# Enter a Figma URL: https://www.figma.com/file/ABC123/My-Design
# (Requires FIGMA_API_TOKEN in .env.local)

# Test comparison
# Visit http://localhost:3000/results
# Click "Load Example Data" to see demo

# Test API endpoints
curl http://localhost:3000/api/health
```

### Development Tips

1. **Hot Reload**: Changes to code automatically reload the dev server
2. **Type Safety**: Run `npm run type-check` to catch TypeScript errors
3. **Linting**: Run `npm run lint:fix` to auto-fix style issues
4. **Debugging**: Use VS Code debugger or browser DevTools
5. **Logs**: Check terminal for console logs from API routes
6. **Performance**: Use Chrome DevTools Performance tab for profiling

### Troubleshooting

**Issue: Playwright browser not found**
```bash
npx playwright install chromium
```

**Issue: Port 3000 already in use**
```bash
# Change port in package.json or:
PORT=3001 npm run dev
```

**Issue: TypeScript errors**
```bash
# Clean and rebuild
rm -rf .next
npm run type-check
npm run build
```

**Issue: Figma API 403 error**
- Verify FIGMA_API_TOKEN is valid
- Check token has access to the file
- Ensure file URL is correct

**Issue: Figma API 429 rate limit**
- Wait 1-2 minutes before retrying
- Check if cache is working (look for "Cache HIT" logs)
- Increase cache TTL if hitting limits frequently
- See [lib/figma/README_RATE_LIMITS.md](./lib/figma/README_RATE_LIMITS.md)

**Issue: Component rendering fails**
- Check component has no external API calls
- Verify all imports are included in upload
- Review console logs for detailed errors

**Issue: Session not found error**
- Files are stored in OS temp directory
- Sessions expire after workflow completes
- Re-upload files if session expired

## 🤝 Contributing

1. Ensure your code passes linting: `npm run lint`
2. Format your code: `npm run format`
3. Type check: `npm run type-check`
4. Build successfully: `npm run build`
5. Test your changes locally
6. Update documentation if adding features

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Docker Documentation](https://docs.docker.com)

## 📄 License

[Your License Here]
