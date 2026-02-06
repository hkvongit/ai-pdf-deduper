// PdfAnalyzerService - Orchestrates the AI-based duplicate detection flow
// This service converts PDF to images and uses OpenAI Vision for comparison

import { pdf } from 'pdf-to-img'
import OpenAiComparisonService, { type AiDuplicate } from './openai_comparison_service.js'

// Duplicate type
export type Duplicate = AiDuplicate

// Statistics about the analysis
export interface AnalysisStats {
  aiDuplicates: number // Number of duplicates found via AI
  uniquePages: number // Number of unique pages
}

// Complete analysis result returned to the controller
export interface AnalysisResult {
  success: boolean // Whether analysis completed successfully
  totalPages: number // Total number of pages in the PDF
  duplicates: Duplicate[] // All duplicates found
  stats: AnalysisStats // Summary statistics
  message: string // Human-readable summary message
  error?: string // Error message if success is false
}

// Interface for page image data used internally
interface PageImage {
  pageNumber: number // 1-indexed page number
  imageBuffer: Buffer // Image data as buffer
}

export default class PdfAnalyzerService {
  // Service instance for AI detection
  private aiService: OpenAiComparisonService

  constructor() {
    // Initialize the AI service
    this.aiService = new OpenAiComparisonService()
  }

  /**
   * Analyze a PDF for duplicate pages using OpenAI Vision
   * @param pdfPath - The path to the PDF file
   * @returns Promise resolving to AnalysisResult
   */
  async analyze(pdfPath: string): Promise<AnalysisResult> {
    try {
      // Step 1: Load the PDF document
      // scale: 2.0 gives better quality for AI text recognition
      const document = await pdf(pdfPath, { scale: 2.0 })
      const totalPages = document.length

      // Check for empty PDF
      if (totalPages === 0) {
        return this.createErrorResult('PDF has no pages')
      }

      // Special case: Single page PDF cannot have duplicates
      if (totalPages === 1) {
        return {
          success: true,
          totalPages: 1,
          duplicates: [],
          stats: { aiDuplicates: 0, uniquePages: 1 },
          message: 'No duplicates possible with single page',
        }
      }

      // Step 2: Convert all pages to images
      const pageImages: PageImage[] = []
      let pageIndex = 1

      for await (const image of document) {
        pageImages.push({
          pageNumber: pageIndex,
          imageBuffer: image,
        })
        pageIndex++
      }

      // Step 3: Run AI comparison on ALL pages
      const aiResult = await this.aiService.findDuplicates(pageImages)

      // Step 4: Format results
      const allDuplicates: Duplicate[] = aiResult.duplicates

      // Calculate statistics
      const stats: AnalysisStats = {
        aiDuplicates: aiResult.duplicates.length,
        uniquePages: totalPages - allDuplicates.length,
      }

      // Generate human-readable message
      const message = this.generateMessage(allDuplicates.length)

      return {
        success: true,
        totalPages,
        duplicates: allDuplicates,
        stats,
        message,
      }
    } catch (error) {
      console.error('PDF Analysis failed:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'

      // Check for common errors
      if (errorMessage.includes('password') || errorMessage.includes('encrypted')) {
        return this.createErrorResult('Password-protected PDFs are not supported')
      }

      return this.createErrorResult('Invalid or corrupted PDF file')
    }
  }

  /**
   * Helper to create error result
   */
  private createErrorResult(message: string): AnalysisResult {
    return {
      success: false,
      totalPages: 0,
      duplicates: [],
      stats: { aiDuplicates: 0, uniquePages: 0 },
      message,
      error: message,
    }
  }

  /**
   * Generate a human-readable message summarizing the analysis
   * @param totalDuplicates - Total number of duplicates found
   * @returns Human-readable summary string
   */
  private generateMessage(totalDuplicates: number): string {
    if (totalDuplicates === 0) {
      return 'No duplicate pages found'
    }

    return `Found ${totalDuplicates} duplicate page${totalDuplicates > 1 ? 's' : ''} (AI detection)`
  }
}
