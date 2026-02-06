# PDF Duplicate Page Detection App

Build a PDF duplicate page detection application with a Next.js frontend for file upload and an AdonisJS backend that uses tiered detection - hash-based comparison first, then OpenAI Vision API for text extraction and comparison.

---

## Implementation Checkpoints

### Backend (AdonisJS)

- [x] **Setup**: Initialize AdonisJS project with required dependencies (pdf-lib, pdf2pic, sharp)
- [x] **HashComparisonService**: Create service for SHA-256 page image hashing
- [ ] **OpenAiComparisonService**: Create service using OpenAI Vision API for text extraction and comparison
- [x] **PdfAnalyzerService**: Create service that orchestrates tiered detection (hash first, then AI)
- [x] **PdfController**: Create controller with upload endpoint and validation
- [x] **Routes & Config**: Configure routes and bodyparser for file uploads
- [ ] **Environment Config**: Add OpenAI API key configuration

### Frontend (Next.js v16)

- [ ] **Setup**: Initialize Next.js v16 project with Tailwind CSS and react-dropzone
- [ ] **FileUploader**: Build component with drag-and-drop support
- [ ] **AnalysisResults**: Build component showing duplicates with detection method indicator
- [ ] **Integration**: Integrate frontend with backend API and handle all error states

### Testing & Polish

- [ ] **Edge Cases**: Test all edge cases (empty PDF, single page, corrupted file, etc.)
- [ ] **OCR Edge Cases**: Test OCR-specific scenarios (image-only pages, low quality scans)
- [ ] **End-to-End**: Complete flow testing from upload to results display

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph frontend [Next.js Frontend]
        UI[Upload UI]
        Results[Results Display]
    end
    
    subgraph backend [AdonisJS Backend]
        Upload[Upload Endpoint]
        Parser[PDF Parser]
        Hasher[Hash Comparison]
        OpenAI[OpenAI Vision API]
        TextCompare[Text Comparison]
        Merger[Result Merger]
    end
    
    UI -->|POST /api/analyze| Upload
    Upload --> Parser
    Parser --> Hasher
    Hasher -->|Hash duplicates| Merger
    Hasher -->|Non-matching pages| OpenAI
    OpenAI --> TextCompare
    TextCompare -->|AI duplicates| Merger
    Merger -->|JSON Response| Results
```

## Tiered Detection Algorithm

```mermaid
flowchart TD
    Start[Start Analysis] --> Extract[Extract all pages as images]
    Extract --> Hash[Compute SHA-256 hash for each page]
    Hash --> CompareHash{Compare hashes}
    CompareHash -->|Match found| MarkHashDup[Mark as hash duplicate]
    CompareHash -->|No match| SendToAI[Send to OpenAI Vision API]
    SendToAI --> ExtractText[Extract text/description]
    ExtractText --> CompareText{Compare text 100% match}
    CompareText -->|Match found| MarkAiDup[Mark as AI duplicate]
    CompareText -->|No match| MarkUnique[Mark as unique]
    MarkHashDup --> Merge[Merge all results]
    MarkAiDup --> Merge
    MarkUnique --> Merge
    Merge --> Return[Return response]
```

## Why OpenAI Vision API?

| Benefit | Description |
|---------|-------------|
| No system dependencies | Unlike Tesseract.js, no GraphicsMagick/Poppler needed |
| Higher accuracy | Better text extraction from low-quality scans |
| Semantic understanding | Can understand content meaning, not just characters |
| Multi-language support | Works with any language without configuration |
| Simple setup | Just need an API key |

## Cost Estimation

- OpenAI Vision API: ~$0.01-0.03 per page (gpt-4o-mini)
- For a 10-page PDF: ~$0.10-0.30 per analysis
- Hash comparison runs first (free) to minimize API calls

---

## Data Flow

1. User uploads PDF via drag-and-drop or file picker
2. Frontend sends PDF to backend via multipart form data
3. Backend validates file (size, type, corruption)
4. Backend extracts each page as an image
5. **Tier 1 - Hash Comparison (Fast):**
   - Compute SHA-256 hash for each page image
   - Compare hashes to find exact visual duplicates
   - Mark matched pages as "hash" duplicates
6. **Tier 2 - OpenAI Vision Comparison (Thorough, only on remaining pages):**
   - Send non-duplicate page images to OpenAI Vision API
   - Extract text content from each page
   - Compare text for 100% match to find near-duplicates
   - Mark matched pages as "ai" duplicates
7. Backend merges results and returns JSON
8. Frontend displays results with detection method indicator

---

## Response Format

```json
{
  "success": true,
  "totalPages": 10,
  "duplicates": [
    { "page": 3, "duplicateOf": 1, "method": "hash" },
    { "page": 7, "duplicateOf": 1, "method": "hash" },
    { "page": 9, "duplicateOf": 5, "method": "ai" }
  ],
  "stats": {
    "hashDuplicates": 2,
    "aiDuplicates": 1,
    "uniquePages": 7
  },
  "message": "Found 3 duplicate pages (2 exact, 1 text-match)"
}
```

---

## Backend Implementation (AdonisJS)

### Project Structure

```
backend/
├── app/
│   ├── controllers/
│   │   └── pdf_controller.ts           # Handle upload and analysis
│   ├── services/
│   │   ├── pdf_analyzer_service.ts     # Orchestrates tiered detection
│   │   ├── hash_comparison_service.ts  # SHA-256 hash comparison
│   │   └── ocr_comparison_service.ts   # Tesseract OCR text comparison
│   └── validators/
│       └── pdf_validator.ts            # File validation rules
├── start/
│   └── routes.ts                       # API routes
├── config/
│   └── bodyparser.ts                   # Configure file upload limits
└── package.json
```

### Key Dependencies

- `pdf-lib` - Read and parse PDF files
- `pdf-poppler` or `pdf2pic` - Convert PDF pages to images
- `crypto` (built-in) - SHA-256 hashing
- `tesseract.js` - OCR text extraction (pure JS, no system dependencies)

### Service Responsibilities

**HashComparisonService:**
- Convert page to image buffer
- Compute SHA-256 hash
- Compare hashes across all pages
- Return hash-based duplicates

**OcrComparisonService:**
- Accept list of non-duplicate page images
- Run Tesseract OCR on each page
- Normalize extracted text (trim whitespace, normalize unicode)
- Compare text for exact 100% match
- Return OCR-based duplicates

**PdfAnalyzerService:**
- Orchestrate the tiered detection flow
- Call HashComparisonService first
- Pass remaining pages to OcrComparisonService
- Merge and format results

### API Endpoint

- **POST** `/api/analyze` - Accepts multipart form with PDF file
- Returns JSON with duplicate analysis results including detection method

### Validation Rules

- Max file size: 10 MB
- Allowed MIME types: `application/pdf`
- File extension: `.pdf`

---

## Frontend Implementation (Next.js v16)

### Project Structure

```
frontend/
├── app/
│   ├── layout.tsx                  # Root layout
│   ├── page.tsx                    # Home page with upload UI
│   ├── components/
│   │   ├── FileUploader.tsx        # Drag-and-drop upload component
│   │   ├── AnalysisResults.tsx     # Display duplicate results
│   │   └── ErrorDisplay.tsx        # Error handling UI
│   └── lib/
│       └── api.ts                  # API client functions
├── public/
└── package.json
```

### Key Dependencies

- `react-dropzone` - Drag-and-drop file upload
- `tailwindcss` - Styling

### UI Components

1. **FileUploader** - Drag-and-drop zone with file picker fallback
2. **AnalysisResults** - Table showing duplicate pages with their originals and detection method badge
   - "Hash" badge (green) - Exact visual duplicate
   - "OCR" badge (blue) - Text content duplicate
3. **StatsDisplay** - Summary showing hash duplicates, OCR duplicates, and unique pages
4. **ErrorDisplay** - User-friendly error messages

---

## Edge Case Handling

### General PDF Errors

| Scenario | Backend Response |
|----------|------------------|
| Empty PDF | `{ success: false, error: "PDF has no pages" }` |
| Single page | `{ success: true, duplicates: [], message: "No duplicates possible" }` |
| No duplicates | `{ success: true, duplicates: [], message: "No duplicate pages found" }` |
| File too large | HTTP 413: `{ success: false, error: "File exceeds 10 MB limit" }` |
| Invalid PDF | HTTP 400: `{ success: false, error: "Invalid or corrupted PDF" }` |
| Wrong file type | HTTP 400: `{ success: false, error: "Only PDF files allowed" }` |
| Password protected | HTTP 400: `{ success: false, error: "Password-protected PDFs not supported" }` |

### OCR-Specific Scenarios

| Scenario | Behavior |
|----------|----------|
| Image-only pages (no text) | OCR returns empty string; pages compared by empty text won't match unless both are empty |
| Very low quality scans | OCR may extract garbled text; unlikely to match other pages (reduces false positives) |
| Pages with only whitespace | Normalized to empty string; may match other blank pages |
| Mixed language content | Tesseract.js handles common languages; results may vary for uncommon scripts |
| OCR timeout on complex page | Set 30-second timeout per page; skip OCR for that page if exceeded |
