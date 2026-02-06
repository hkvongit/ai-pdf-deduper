// PdfValidator - Validates uploaded PDF files using VineJS
// Ensures file type, extension, MIME type, and size are within acceptable limits

import vine from '@vinejs/vine'
import type { FieldContext } from '@vinejs/vine/types'

// Interface for the file object properties we need to check
interface FileWithMime {
  type?: string // MIME type main part (e.g., 'application')
  subtype?: string // MIME type subpart (e.g., 'pdf')
}

/**
 * Custom validation rule to check MIME type of uploaded file
 * Ensures the file content type matches allowed MIME types
 */
const isPdfMimeType = vine.createRule(
  (value: unknown, _options: undefined, field: FieldContext) => {
    // Cast to file object to access MIME type properties
    const file = value as FileWithMime

    // List of allowed MIME types for PDF files
    const allowedMimeTypes = ['application/pdf']

    // Check if the file's MIME type is in the allowed list
    if (!file.type || !file.subtype || !allowedMimeTypes.includes(`${file.type}/${file.subtype}`)) {
      field.report('The file must be a valid PDF document', 'isPdfMimeType', field)
    }
  }
)

/**
 * Validator for PDF file upload
 * Validates:
 * - File is present
 * - File extension is .pdf
 * - File MIME type is application/pdf (via custom rule)
 * - File size is within 20MB limit
 */
export const pdfUploadValidator = vine.compile(
  vine.object({
    // The uploaded PDF file with extension and size validation
    pdf: vine
      .file({
        // Maximum file size: 20MB
        size: '20mb',
        // Allowed file extensions
        extnames: ['pdf'],
      })
      // Apply custom MIME type validation
      .use(isPdfMimeType()),
  })
)
