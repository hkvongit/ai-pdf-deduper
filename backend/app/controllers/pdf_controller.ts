// PdfController - Handles PDF file upload and analysis requests
// This controller receives the uploaded PDF and coordinates the analysis

import type { HttpContext } from '@adonisjs/core/http'
import { pdfUploadValidator } from '#validators/pdf_validator'
import PdfAnalyzerService from '#services/pdf_analyzer_service'

export default class PdfController {
  /**
   * Handle PDF upload and analyze for duplicate pages
   * POST /api/analyze
   *
   * @param ctx - HTTP context containing request and response
   * @returns JSON response with analysis results
   */
  async analyze({ request, response }: HttpContext) {
    try {
      // Step 1: Validate the uploaded file using VineJS validator
      const payload = await request.validateUsing(pdfUploadValidator)

      // Step 2: Get the temporary file path
      // The file is temporarily stored by bodyparser middleware
      const pdfFile = payload.pdf

      // Ensure the file was uploaded and has a tmp path
      if (!pdfFile.tmpPath) {
        return response.badRequest({
          success: false,
          error: 'File upload failed - no temporary file created',
        })
      }

      // Step 3: Create analyzer service and run analysis
      // We pass the file path directly to the service for efficiency with pdf-to-img
      const analyzerService = new PdfAnalyzerService()
      const result = await analyzerService.analyze(pdfFile.tmpPath)

      // Step 4: Return appropriate response based on analysis result
      if (!result.success) {
        // Analysis failed (invalid PDF, corrupted, etc.)
        return response.badRequest({
          success: false,
          error: result.error || 'Analysis failed',
        })
      }

      // Success - return the analysis results
      return response.ok({
        success: true,
        totalPages: result.totalPages,
        duplicates: result.duplicates,
        stats: result.stats,
        message: result.message,
      })
    } catch (error) {
      // Handle validation errors (wrong file type, too large, etc.)
      if (error.code === 'E_VALIDATION_ERROR') {
        return response.badRequest({
          success: false,
          error: 'Only PDF files are allowed (max 20MB)',
          details: error.messages,
        })
      }

      // Handle file size exceeded (from bodyparser)
      if (error.code === 'E_REQUEST_ENTITY_TOO_LARGE') {
        return response.status(413).send({
          success: false,
          error: 'File size exceeds 20MB limit',
        })
      }

      // Log unexpected errors for debugging
      console.error('Unexpected error in PDF analysis:', error)

      // Return generic error for unexpected failures
      return response.internalServerError({
        success: false,
        error: 'An unexpected error occurred during analysis',
      })
    }
  }
}
