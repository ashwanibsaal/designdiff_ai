# AST Module

This module provides utilities for parsing, extracting, and analyzing code files.

## Features

- ✅ **ZIP File Extraction** - Extract ZIP archives to temporary directories
- ✅ **File Walking** - Recursively collect files from directories
- ✅ **Smart Filtering** - Ignore node_modules, build artifacts, etc.
- ✅ **Multi-Format Support** - Handle React files (.ts, .tsx, .js, .jsx) and styles (.css, .scss)
- ✅ **Automatic Cleanup** - Manage temporary directory lifecycle

## Usage

### Basic File Upload Processing

```typescript
import { processUploadedFiles } from '@/lib/ast';

// Process uploaded files (ZIP or individual files)
const result = await processUploadedFiles(files, {
  extensions: ['.ts', '.tsx', '.js', '.jsx'],
  ignorePatterns: ['node_modules', 'dist', 'build'],
  includeContent: false,
});

console.log(`Found ${result.totalFiles} files`);
console.log(`Total size: ${result.totalSize} bytes`);
console.log(`Extracted to: ${result.extractionPath}`);
```

### Walking Directories

```typescript
import { walkDirectory } from '@/lib/ast';

// Collect all React files from a directory
const files = await walkDirectory('/path/to/project', {
  extensions: ['.tsx', '.ts'],
  ignorePatterns: ['node_modules', '.next'],
  maxDepth: 20,
  includeContent: true,
});

files.forEach(file => {
  console.log(`${file.relativePath} (${file.size} bytes)`);
});
```

### ZIP Extraction

```typescript
import { extractZipFile, cleanupTempDirectory } from '@/lib/ast';

// Extract a ZIP file
const extractPath = await extractZipFile(zipBuffer);
console.log(`Extracted to: ${extractPath}`);

// Clean up when done
cleanupTempDirectory(extractPath);
```

### File Statistics

```typescript
import { getFileStatistics } from '@/lib/ast';

const stats = getFileStatistics(files);

console.log(`Total files: ${stats.totalFiles}`);
console.log(`Total size: ${stats.totalSize} bytes`);

Object.entries(stats.byExtension).forEach(([ext, data]) => {
  console.log(`${ext}: ${data.count} files, ${data.size} bytes`);
});
```

### Cleanup Management

```typescript
import { cleanupManager } from '@/lib/ast/cleanup-manager';

// Schedule automatic cleanup after 1 hour
cleanupManager.scheduleCleanup(extractPath, 60 * 60 * 1000);

// Or cleanup immediately
cleanupManager.cleanupNow(extractPath);
```

## API Types

### ParsedFile

```typescript
interface ParsedFile {
  path: string;           // Absolute path
  relativePath: string;   // Relative path from base
  name: string;           // File name
  extension: string;      // File extension (e.g., '.tsx')
  size: number;          // File size in bytes
  content?: string;      // File content (if includeContent: true)
}
```

### FileWalkerOptions

```typescript
interface FileWalkerOptions {
  extensions?: string[];      // File extensions to include
  ignorePatterns?: string[];  // Patterns to ignore
  maxDepth?: number;          // Maximum directory depth
  includeContent?: boolean;   // Whether to read file contents
}
```

### ExtractionResult

```typescript
interface ExtractionResult {
  files: ParsedFile[];        // Array of parsed files
  totalFiles: number;         // Total number of files
  totalSize: number;          // Total size in bytes
  extractionPath: string;     // Path where files were extracted
}
```

## Default Ignore Patterns

The following patterns are ignored by default:

- `node_modules`
- `dist`
- `build`
- `.next`
- `out`
- `coverage`
- `.git`
- `.cache`
- `tmp` / `temp`
- `__pycache__`
- `.DS_Store`
- `package-lock.json`
- `yarn.lock`
- `pnpm-lock.yaml`

## Supported File Extensions

### React Files
- `.ts` - TypeScript
- `.tsx` - TypeScript + JSX
- `.js` - JavaScript
- `.jsx` - JavaScript + JSX

### Style Files
- `.css` - CSS
- `.scss` - SCSS
- `.sass` - Sass
- `.less` - Less

## Error Handling

All functions throw descriptive errors that can be caught and handled:

```typescript
try {
  const result = await processUploadedFiles(files);
} catch (error) {
  if (error instanceof Error) {
    console.error(`Processing failed: ${error.message}`);
  }
}
```

## Security Considerations

1. **Path Traversal Protection** - All paths are normalized and validated
2. **File Size Limits** - Large files (>10MB default) are rejected
3. **Extension Validation** - Only allowed extensions are processed
4. **Temporary Files** - Automatic cleanup prevents disk space issues
5. **Pattern Matching** - Ignore patterns prevent processing sensitive files

## Performance Tips

1. **Don't Include Content Initially** - Set `includeContent: false` for large file sets
2. **Use Appropriate Max Depth** - Limit directory traversal depth
3. **Schedule Cleanup** - Use `cleanupManager` for automatic cleanup
4. **Filter Extensions** - Only process files you need

## Examples

See the `/api/ingest-code` endpoint for a complete implementation example.

