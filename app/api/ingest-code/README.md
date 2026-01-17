# File Upload API - `/api/ingest-code`

API endpoint for uploading and processing React code files.

## Endpoints

### POST `/api/ingest-code`

Upload and process React code files (ZIP or individual files).

#### Request

**Content-Type:** `multipart/form-data`

**Body Parameters:**
- `files`: File[] - Array of files to upload

**Accepted File Types:**
- `.zip` - ZIP archive containing React project
- `.ts`, `.tsx` - TypeScript/React files
- `.js`, `.jsx` - JavaScript/React files
- `.css`, `.scss`, `.sass`, `.less` - Style files

#### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "files": [
      {
        "path": "src/App.tsx",
        "name": "App.tsx",
        "extension": ".tsx",
        "size": 1024
      }
    ],
    "extractionPath": "/tmp/designdiff-abc123",
    "statistics": {
      "totalFiles": 10,
      "totalSize": 15360,
      "byExtension": {
        ".tsx": { "count": 5, "size": 10240 },
        ".css": { "count": 5, "size": 5120 }
      }
    }
  },
  "message": "Successfully processed 10 file(s)"
}
```

#### Error Responses

**400 Bad Request** - No files or invalid file types
```json
{
  "error": "No files provided"
}
```

**400 Bad Request** - Invalid file types
```json
{
  "error": "Invalid file types detected",
  "invalidFiles": ["file.pdf"],
  "allowedExtensions": [".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".zip"]
}
```

**500 Internal Server Error**
```json
{
  "error": "Failed to process uploaded files",
  "details": "Error message here"
}
```

### GET `/api/ingest-code`

Get information about the API endpoint.

#### Response (200 OK)

```json
{
  "endpoint": "/api/ingest-code",
  "method": "POST",
  "description": "Upload and process React code files",
  "acceptedFormats": {
    "single": "ZIP file containing React project",
    "multiple": "Individual React files (.ts, .tsx, .js, .jsx, .css, .scss)"
  },
  "ignorePatterns": [
    "node_modules",
    "dist",
    "build",
    ".next",
    "out",
    "coverage",
    ".git"
  ]
}
```

### GET `/api/ingest-code/[sessionId]?file=path/to/file.tsx`

Retrieve the content of a specific file from a previous upload session.

#### Query Parameters
- `file`: string (required) - Relative path to the file

#### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "path": "src/App.tsx",
    "content": "import React from 'react'...",
    "size": 1024
  }
}
```

### DELETE `/api/ingest-code/[sessionId]`

Clean up temporary files for a session.

#### Response (200 OK)

```json
{
  "success": true,
  "message": "Session abc123 cleaned up successfully"
}
```

## Usage Examples

### Example 1: Upload a ZIP File

```javascript
const formData = new FormData();
const zipFile = new File([zipBlob], 'project.zip', { type: 'application/zip' });
formData.append('files', zipFile);

const response = await fetch('/api/ingest-code', {
  method: 'POST',
  body: formData,
});

const result = await response.json();
console.log(`Processed ${result.data.statistics.totalFiles} files`);
```

### Example 2: Upload Multiple Files

```javascript
const formData = new FormData();

const files = [
  new File(['content'], 'App.tsx', { type: 'text/plain' }),
  new File(['content'], 'styles.css', { type: 'text/css' }),
];

files.forEach(file => formData.append('files', file));

const response = await fetch('/api/ingest-code', {
  method: 'POST',
  body: formData,
});

const result = await response.json();
```

### Example 3: Retrieve File Content

```javascript
const sessionId = 'abc123';
const filePath = 'src/App.tsx';

const response = await fetch(
  `/api/ingest-code/${sessionId}?file=${encodeURIComponent(filePath)}`
);

const result = await response.json();
console.log(result.data.content);
```

### Example 4: Cleanup Session

```javascript
const sessionId = 'abc123';

await fetch(`/api/ingest-code/${sessionId}`, {
  method: 'DELETE',
});
```

### Example 5: React Component

```tsx
'use client';

import { useState } from 'react';

export default function FileUpload() {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (files.length === 0) return;

    setLoading(true);
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));

    try {
      const response = await fetch('/api/ingest-code', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        multiple
        accept=".ts,.tsx,.js,.jsx,.css,.scss,.zip"
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      <button onClick={handleUpload} disabled={loading}>
        {loading ? 'Uploading...' : 'Upload'}
      </button>
      
      {result && (
        <div>
          <h3>Results:</h3>
          <p>Total Files: {result.data.statistics.totalFiles}</p>
          <p>Total Size: {result.data.statistics.totalSize} bytes</p>
          <ul>
            {result.data.files.map((file: any) => (
              <li key={file.path}>{file.path}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
```

### Example 6: cURL

```bash
# Upload a ZIP file
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@/path/to/project.zip"

# Upload multiple files
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@src/App.tsx" \
  -F "files=@src/styles.css"

# Get file content
curl "http://localhost:3000/api/ingest-code/abc123?file=src/App.tsx"

# Cleanup session
curl -X DELETE http://localhost:3000/api/ingest-code/abc123
```

## Features

✅ **ZIP Support** - Automatically extracts ZIP archives  
✅ **Multi-file Upload** - Handle multiple files in one request  
✅ **Smart Filtering** - Ignores node_modules, build artifacts, etc.  
✅ **File Statistics** - Get detailed statistics by file type  
✅ **Temporary Storage** - Files extracted to temporary directories  
✅ **Session Management** - Retrieve or cleanup files by session  
✅ **Type Safety** - Full TypeScript support  
✅ **Error Handling** - Comprehensive error messages  

## Ignored Patterns

The API automatically ignores the following:

- `node_modules/`
- `dist/`, `build/`
- `.next/`, `out/`
- `coverage/`
- `.git/`
- `.cache/`
- `tmp/`, `temp/`
- Lock files (`package-lock.json`, `yarn.lock`, etc.)

## File Size Limits

- Individual files: 10MB (default, configurable)
- Total upload size: Limited by Next.js configuration

## Security

- ✅ Path traversal protection
- ✅ File type validation
- ✅ Extension whitelist
- ✅ Automatic cleanup of temporary files
- ✅ Session isolation

## Configuration

To modify file size limits, update `next.config.ts`:

```typescript
const nextConfig: NextConfig = {
  // ... other config
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // Adjust as needed
    },
  },
};
```

## Notes

1. **Temporary Files**: Extracted files are stored in temporary directories and should be cleaned up after processing
2. **Session IDs**: In production, store session metadata in a database
3. **Content Loading**: File content is not loaded by default for performance. Use the session endpoint to retrieve specific files
4. **Concurrent Uploads**: The API handles multiple concurrent uploads independently

## Troubleshooting

### "No files provided" error
- Ensure files are attached with the `files` field name in FormData
- Check that files are not empty

### "Invalid file types detected" error
- Only upload supported file types
- Check file extensions match the allowed list

### "File too large" error
- Reduce file size or increase the limit in Next.js config
- Split large uploads into multiple requests

### Files not found in ZIP
- Ensure the ZIP contains supported file types
- Check that files are not in ignored directories (node_modules, etc.)

