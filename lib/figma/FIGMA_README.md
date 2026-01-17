# Figma File Ingestion System

A comprehensive system for fetching Figma design files via REST API and converting design nodes into component fingerprints for comparison with React components.

## Overview

The Figma ingestion system:
- Fetches design files from Figma's REST API
- Extracts visual features (colors, typography, layout)
- Filters meaningful design nodes (ignoring individual shapes)
- Generates component fingerprints compatible with React component fingerprints
- Enables design-code comparison

## Features

### 🎨 Visual Feature Extraction
- **Colors**: Background, text, and border colors
- **Typography**: Font families, sizes, weights, line heights
- **Layout**: Dimensions, aspect ratios, padding, spacing
- **Shape Properties**: Corner radius, border styles

### 🧠 Semantic Analysis
- **Component Role Detection**: Button, input, card, text, etc.
- **Layout Intent**: Auto-layout detection (horizontal/vertical)
- **Text Content**: Extracted from text nodes
- **Interactivity Hints**: Based on node types and names

### 🔍 Smart Filtering
- Ignores document and canvas nodes
- Focuses on meaningful UI components
- Skips individual shapes unless they're part of components
- Filters by size (minimum 10×10px)

## Setup

### 1. Get Figma Access Token

1. Go to https://www.figma.com/settings
2. Scroll to "Personal Access Tokens"
3. Click "Generate new token"
4. Copy the token (starts with `figd_`)

### 2. Configure Environment

Add to `.env.local`:

```bash
FIGMA_API_TOKEN=figd_your_token_here
```

Or provide the token in API requests.

## Usage

### API Endpoint

#### POST `/api/figma-ingest`

Ingest a Figma file and generate fingerprints.

**Request Body:**

```json
{
  "figmaUrl": "https://www.figma.com/file/ABC123/My-Design",
  "accessToken": "figd_...",
  "generateFingerprints": true
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "extractionResult": {
      "fileInfo": {
        "fileKey": "ABC123",
        "fileName": "My Design",
        "lastModified": "2026-01-17T...",
        "version": "1234567890"
      },
      "nodes": [...],
      "totalNodes": 150,
      "processedNodes": 45,
      "skippedNodes": 105
    },
    "fingerprints": [...],
    "summary": {
      "fileName": "My Design",
      "totalNodes": 150,
      "meaningfulNodes": 45,
      "nodeTypeBreakdown": {
        "frames": 20,
        "text": 15,
        "components": 8,
        "instances": 2,
        "shapes": 0
      },
      "uniqueColors": 12
    }
  }
}
```

### Programmatic Usage

```typescript
import {
  fetchFigmaFile,
  extractFigmaFeatures,
  filterMeaningfulNodes,
  generateFigmaFingerprints,
} from '@/lib/figma';

// Fetch file
const figmaFile = await fetchFigmaFile('ABC123', 'figd_...');

// Extract features
const allFeatures = extractFigmaFeatures(figmaFile.document);

// Filter meaningful nodes
const meaningfulNodes = filterMeaningfulNodes(allFeatures);

// Generate fingerprints
const fingerprints = generateFigmaFingerprints(meaningfulNodes);

console.log(`Generated ${fingerprints.length} fingerprints`);
```

### Parse Figma URLs

```typescript
import { parseFigmaUrl } from '@/lib/figma';

// From full URL
const key1 = parseFigmaUrl('https://www.figma.com/file/ABC123/My-Design');
// Returns: "ABC123"

// From design URL
const key2 = parseFigmaUrl('https://www.figma.com/design/ABC123/My-Design');
// Returns: "ABC123"

// Direct key
const key3 = parseFigmaUrl('ABC123');
// Returns: "ABC123"
```

## Extracted Features

### FigmaNodeFeatures

Each processed node includes:

```typescript
interface FigmaNodeFeatures {
  id: string;
  name: string;
  type: NodeType;
  
  // Colors
  colors: {
    backgrounds: string[];  // Hex values
    texts: string[];
    borders: string[];
  };
  
  // Typography (for text nodes)
  typography?: {
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    lineHeight?: number;
  };
  
  // Text content
  text?: string;
  
  // Layout
  layout: {
    width: number;
    height: number;
    x: number;
    y: number;
  };
  
  // Shape properties
  cornerRadius?: number;
  
  // Auto-layout
  layoutMode?: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
  padding?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  itemSpacing?: number;
}
```

## Filtering Logic

### Nodes that are ALWAYS processed:
- Components (`COMPONENT`)
- Component instances (`INSTANCE`)
- Text nodes with content

### Nodes that are CONDITIONALLY processed:
- **Frames**: If they have auto-layout OR backgrounds + reasonable size
- **Shapes**: If they have fills AND are larger than 10×10px

### Nodes that are SKIPPED:
- Document and Canvas nodes
- Invisible nodes
- Small decorative shapes (<10×10px)
- Empty containers
- Individual vector paths

## Fingerprint Generation

Figma nodes are converted to the same fingerprint format as React components:

```typescript
interface ComponentFingerprint {
  componentName: string;        // Figma node name
  timestamp: string;
  version: string;
  hash: string;                 // SHA-256 hash
  vectorRepresentation: number[]; // 33D vector
  
  visual: VisualFeatures;
  semantic: SemanticFeatures;
}
```

### Role Detection

The system automatically detects component roles:

| Figma Pattern | Detected Role | Confidence |
|--------------|---------------|------------|
| Component/Instance with "button" in name | button | 90% |
| Component/Instance with "input"/"field" in name | input | 90% |
| Component/Instance with "card" in name | card | 90% |
| Text node with fontSize > 20 | heading | 80% |
| Text node with fontSize ≤ 20 | text | 95% |
| Frame with auto-layout | container | 75% |
| Frame with background + corner radius | card | 70% |
| Small shape (<50×50px) | icon | 70% |

## Examples

### Example 1: Basic Ingestion

```bash
curl -X POST http://localhost:3000/api/figma-ingest \
  -H "Content-Type: application/json" \
  -d '{
    "figmaUrl": "https://www.figma.com/file/ABC123/My-Design"
  }'
```

### Example 2: With Custom Token

```bash
curl -X POST http://localhost:3000/api/figma-ingest \
  -H "Content-Type: application/json" \
  -d '{
    "figmaUrl": "ABC123",
    "accessToken": "figd_your_token_here",
    "generateFingerprints": true
  }'
```

### Example 3: Features Only (No Fingerprints)

```bash
curl -X POST http://localhost:3000/api/figma-ingest \
  -H "Content-Type: application/json" \
  -d '{
    "figmaUrl": "ABC123",
    "generateFingerprints": false
  }'
```

### Example 4: Compare Figma with React

```typescript
import { fetchFigmaFile, generateFigmaFingerprints } from '@/lib/figma';
import { renderReactComponent, generateFingerprint, compareFingerprints } from '@/lib/renderer';

// Get Figma design
const figmaFile = await fetchFigmaFile('ABC123', token);
const figmaFeatures = extractFigmaFeatures(figmaFile.document);
const meaningfulNodes = filterMeaningfulNodes(figmaFeatures);
const figmaFingerprints = generateFigmaFingerprints(meaningfulNodes);

// Get React component
const renderResult = await renderReactComponent({
  filePath: './Button.tsx',
});
const reactFingerprint = generateFingerprint(renderResult, 'Button');

// Find matching Figma design
const matches = figmaFingerprints.map(figmaFp => ({
  name: figmaFp.componentName,
  comparison: compareFingerprints(reactFingerprint, figmaFp),
})).sort((a, b) => b.comparison.score - a.comparison.score);

console.log('Best match:', matches[0].name);
console.log('Similarity:', matches[0].comparison.score + '%');
```

## API Response Details

### Success Response

```json
{
  "success": true,
  "data": {
    "extractionResult": {
      "fileInfo": {...},
      "nodes": [...],
      "totalNodes": 150,
      "processedNodes": 45,
      "skippedNodes": 105
    },
    "fingerprints": [...],
    "summary": {
      "fileName": "My Design",
      "fileKey": "ABC123",
      "lastModified": "2026-01-17T...",
      "totalNodes": 150,
      "meaningfulNodes": 45,
      "skippedNodes": 105,
      "nodeTypeBreakdown": {
        "frames": 20,
        "text": 15,
        "components": 8,
        "instances": 2,
        "shapes": 0
      },
      "uniqueColors": 12,
      "fingerprintsGenerated": true
    }
  }
}
```

### Error Responses

**Invalid URL:**
```json
{
  "success": false,
  "error": "Invalid Figma URL. Please provide a valid Figma file URL or file key."
}
```

**Invalid Token:**
```json
{
  "success": false,
  "error": "Invalid Figma access token or no permission to access file"
}
```

**File Not Found:**
```json
{
  "success": false,
  "error": "Figma file not found"
}
```

## Console Logging

The system provides comprehensive console logging:

```
📥 [Figma Ingest API] Received ingestion request
⏰ Timestamp: 2026-01-17T...
📦 Request body: { ... }
✅ Inputs validated
🔍 Parsing Figma URL: https://www.figma.com/file/ABC123/...
✅ Extracted file key: ABC123

📥 [Figma Client] Fetching Figma file...
🔑 File key: ABC123
🌐 Making API request to: https://api.figma.com/v1/files/ABC123
📊 Response status: 200 OK
✅ File fetched successfully
📄 File name: My Design
📅 Last modified: 2026-01-17T...

🔍 [Figma Extractor] Extracting features from Figma nodes...
✅ Feature extraction complete
📊 Processed 45 meaningful nodes
📈 Node type breakdown:
  • Frames: 20
  • Text nodes: 15
  • Components: 8
  • Instances: 2
  • Shapes: 0
🎨 Unique colors found: 12

🔍 [Figma Extractor] Filtering meaningful nodes...
✅ Filtered to 45 meaningful nodes (from 150)
📉 Skipped 105 nodes

🔍 [Batch Figma Fingerprint] Generating 45 fingerprints...
🔍 [Figma Fingerprint] Generating fingerprint for "Button"...
📦 Node type: COMPONENT
🎯 Detected role: button (confidence: 90%)
🎨 Colors: 3
📐 Dimensions: 120×40
🔑 Hash: a3f2b8c4...
✅ Fingerprint generated
✅ Generated 45 fingerprints

✅ [Figma Ingest API] Ingestion complete
```

## Limitations

1. **Authentication**: Requires Figma Personal Access Token
2. **Rate Limits**: Figma API has rate limits (check their docs)
3. **File Size**: Very large files may be slow to process
4. **Private Files**: Token must have access to the file
5. **Images**: Image fills are detected but not downloaded
6. **Prototyping**: Interaction data is not extracted
7. **Variants**: Component variants are treated as separate components

## Best Practices

1. **Use Environment Variables**: Store tokens in `.env.local`, not in code
2. **Filter Wisely**: Use `generateFingerprints: false` for quick previews
3. **Cache Results**: Store extraction results to avoid repeated API calls
4. **Compare Similar Types**: Match Figma buttons with React buttons
5. **Batch Processing**: Process multiple files in sequence
6. **Error Handling**: Always check `success` field in responses

## Troubleshooting

### "Invalid Figma access token"
- Check token is valid at https://www.figma.com/settings
- Ensure token hasn't expired
- Verify token has access to the file

### "Figma file not found"
- Check file URL is correct
- Verify file exists and you have permission
- Try accessing file in browser first

### "No meaningful nodes found"
- File might only contain individual shapes
- Try a file with actual UI components
- Check if nodes are visible (not hidden)

### Too many nodes skipped
- This is normal for files with many decorative elements
- System focuses on UI components, not individual paths
- Check `nodeTypeBreakdown` to see what was kept

## Future Enhancements

- [ ] Support for component variants
- [ ] Image download and comparison
- [ ] Prototyping/interaction data extraction
- [ ] Multi-page support
- [ ] Batch file processing
- [ ] Figma plugin integration
- [ ] Real-time file watching
- [ ] Style library extraction

## Related Documentation

- [Component Fingerprinting](../renderer/FINGERPRINT_README.md)
- [Fingerprint Comparison](../renderer/FINGERPRINT_README.md#comparison-algorithm)
- [Figma REST API Docs](https://www.figma.com/developers/api)

