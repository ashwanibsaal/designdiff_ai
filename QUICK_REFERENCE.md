# Quick Reference: File Upload API

## 🚀 Quick Start

```bash
# 1. Start server
npm run dev

# 2. Test upload
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@project.zip"

# 3. Or visit web UI
open http://localhost:3000/upload
```

## 📡 API Endpoints

### Upload Files
```bash
POST /api/ingest-code
Content-Type: multipart/form-data
Body: files (File[])
```

### Get File Content
```bash
GET /api/ingest-code/[sessionId]?file=path/to/file.tsx
```

### Cleanup Session
```bash
DELETE /api/ingest-code/[sessionId]
```

### Get API Info
```bash
GET /api/ingest-code
```

## 💻 Code Examples

### React Component

```tsx
'use client';
import { useState } from 'react';

export default function Uploader() {
  const [files, setFiles] = useState<File[]>([]);

  const upload = async () => {
    const formData = new FormData();
    files.forEach(f => formData.append('files', f));
    
    const res = await fetch('/api/ingest-code', {
      method: 'POST',
      body: formData,
    });
    
    const data = await res.json();
    console.log(data);
  };

  return (
    <input
      type="file"
      multiple
      onChange={(e) => setFiles(Array.from(e.target.files || []))}
    />
  );
}
```

### TypeScript

```typescript
import { processUploadedFiles } from '@/lib/ast';

// Process files
const result = await processUploadedFiles(files, {
  extensions: ['.tsx', '.ts'],
  includeContent: false,
});

console.log(`Found ${result.totalFiles} files`);
```

### cURL

```bash
# Single ZIP
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@project.zip"

# Multiple files
curl -X POST http://localhost:3000/api/ingest-code \
  -F "files=@App.tsx" \
  -F "files=@styles.css"
```

## 📁 File Types

**Supported:**
- `.ts`, `.tsx` - TypeScript/React
- `.js`, `.jsx` - JavaScript/React  
- `.css`, `.scss`, `.sass`, `.less` - Styles
- `.zip` - Archives

**Auto-ignored:**
- `node_modules/`, `dist/`, `build/`
- `.next/`, `.git/`, `.cache/`
- Lock files

## 🔧 Utilities

```typescript
// Walk directory
import { walkDirectory } from '@/lib/ast';
const files = await walkDirectory('/path', {
  extensions: ['.tsx'],
  ignorePatterns: ['node_modules'],
});

// Get statistics
import { getFileStatistics } from '@/lib/ast';
const stats = getFileStatistics(files);

// Cleanup
import { cleanupManager } from '@/lib/ast';
cleanupManager.scheduleCleanup(path, 3600000); // 1 hour
```

## 📊 Response Format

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
        ".tsx": { "count": 5, "size": 10240 }
      }
    }
  },
  "message": "Successfully processed 10 file(s)"
}
```

## ⚙️ Configuration

```typescript
// next.config.ts
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // Adjust file size limit
    },
  },
};
```

## 🐛 Common Issues

### No files uploaded
- Check FormData field name is `files`
- Ensure files array is not empty

### Invalid file type
- Only upload supported extensions
- Check file extension matches allowed list

### File too large
- Increase `bodySizeLimit` in config
- Default limit is 10MB

## 📚 Documentation

- **[INGEST_API.md](./INGEST_API.md)** - Complete API guide
- **[lib/ast/README.md](./lib/ast/README.md)** - Module docs
- **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** - Implementation details

## 🎯 Key Features

✅ ZIP extraction  
✅ Multi-file upload  
✅ Smart filtering  
✅ Type validation  
✅ Auto cleanup  
✅ Session management  
✅ Web interface  
✅ Full TypeScript  

## 🔗 URLs

- **Web UI**: http://localhost:3000/upload
- **API**: http://localhost:3000/api/ingest-code
- **Health**: http://localhost:3000/api/health

---

**Need help?** Check the full documentation in [INGEST_API.md](./INGEST_API.md)

