// OpenAiComparisonService - Handles AI-based duplicate detection for PDF pages
// This service uses OpenAI Vision API to extract text from page images and find duplicates

import OpenAI from 'openai'

// Interface representing extracted text from a page
export interface PageText {
  pageNumber: number // 1-indexed page number
  text: string // Normalized extracted text
}

// Interface representing a duplicate page found via AI comparison
export interface AiDuplicate {
  page: number // The page that is a duplicate
  duplicateOf: number // The original page number
  method: 'ai' // Detection method identifier
}

// Result returned by the AI comparison service
export interface AiComparisonResult {
  duplicates: AiDuplicate[] // List of duplicate pages found via text comparison
  pageTexts: PageText[] // All extracted texts for reference
}

export default class OpenAiComparisonService {
  // OpenAI client instance
  private client: OpenAI

  // Model to use for vision tasks (gpt-4o-mini is cost-effective)
  private readonly MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'

  // Maximum tokens for response
  private readonly MAX_TOKENS = Number(process.env.MAX_TOKENS) || 4096

  constructor() {
    // Initialize OpenAI client with API key from environment
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }

  /**
   * Normalize extracted text for comparison
   * - Trims whitespace from start and end
   * - Normalizes unicode characters
   * - Collapses multiple whitespace to single space
   * - Converts to lowercase for case-insensitive comparison
   * @param text - Raw text from AI extraction
   * @returns Normalized text string
   */
  normalizeText(text: string): string {
    return text
      .normalize('NFKC') // Normalize unicode characters
      .replace(/\s+/g, ' ') // Collapse multiple whitespace to single space
      .trim() // Remove leading/trailing whitespace
      .toLowerCase() // Convert to lowercase for case-insensitive comparison
  }

  /**
   * Convert image buffer to base64 data URL
   * @param imageBuffer - The image data as a Buffer
   * @returns Base64 data URL string
   */
  private bufferToBase64DataUrl(imageBuffer: Buffer): string {
    // Detect image type from buffer signature
    let mimeType = 'image/png' // Default to PNG

    // Check for JPEG signature (FF D8 FF)
    if (imageBuffer[0] === 0xff && imageBuffer[1] === 0xd8 && imageBuffer[2] === 0xff) {
      mimeType = 'image/jpeg'
    }

    // Convert buffer to base64
    const base64 = imageBuffer.toString('base64')

    return `data:${mimeType};base64,${base64}`
  }

  /**
   * Extract text from an image buffer using OpenAI Vision API
   * @param imageBuffer - The image data as a Buffer
   * @returns Promise resolving to extracted text (empty string if extraction fails)
   */
  private async extractText(imageBuffer: Buffer): Promise<string> {
    try {
      // Validate buffer has minimum size
      if (!imageBuffer || imageBuffer.length < 100) {
        console.warn('Invalid or empty image buffer, skipping AI extraction')
        return ''
      }

      // Convert buffer to base64 data URL
      const imageDataUrl = this.bufferToBase64DataUrl(imageBuffer)

      // Call OpenAI Vision API
      const response = await this.client.chat.completions.create({
        model: this.MODEL,
        max_tokens: this.MAX_TOKENS,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract ALL text content from this image exactly as it appears. Include all text, numbers, and symbols. If there is no text, respond with "NO_TEXT_CONTENT". Do not add any commentary or explanation.',
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageDataUrl,
                  detail: 'high', // Use high detail for better text extraction
                },
              },
            ],
          },
        ],
      })

      // Extract text from response
      const extractedText = response.choices[0]?.message?.content || ''

      // Handle "no text" response
      if (extractedText.toUpperCase().includes('NO_TEXT_CONTENT')) {
        return ''
      }

      // Return normalized text
      return this.normalizeText(extractedText)
    } catch (error) {
      // Log error but don't fail - return empty string for this page
      console.error('AI text extraction failed:', error instanceof Error ? error.message : error)
      return ''
    }
  }

  /**
   * Find duplicate pages by comparing extracted text (100% match required)
   * @param pageImages - Array of objects containing page number and image buffer
   * @returns Promise resolving to AiComparisonResult with duplicates
   */
  async findDuplicates(
    pageImages: { pageNumber: number; imageBuffer: Buffer }[]
  ): Promise<AiComparisonResult> {
    // Array to store extracted text for each page
    const pageTexts: PageText[] = []

    // Extract text from all pages
    // Processing sequentially to respect API rate limits
    for (const { pageNumber, imageBuffer } of pageImages) {
      console.log(`Extracting text from page ${pageNumber} using OpenAI Vision...`)
      const text = await this.extractText(imageBuffer)
      pageTexts.push({ pageNumber, text })
    }

    // Map to track first occurrence of each text (text -> page number)
    // Only track non-empty texts to avoid matching blank pages incorrectly
    const textToFirstPage: Map<string, number> = new Map()

    // Array to store found duplicates
    const duplicates: AiDuplicate[] = []

    // Compare texts to find duplicates (100% match required)
    for (const { pageNumber, text } of pageTexts) {
      // Skip empty texts - they could be image-only pages
      // We don't want to mark all image-only pages as duplicates of each other
      if (text.length === 0) {
        continue
      }

      // Check if we've seen this exact text before
      const existingPage = textToFirstPage.get(text)

      if (existingPage !== undefined) {
        // This is a duplicate - exact text match found
        duplicates.push({
          page: pageNumber,
          duplicateOf: existingPage,
          method: 'ai',
        })
      } else {
        // First occurrence of this text - store it
        textToFirstPage.set(text, pageNumber)
      }
    }

    return {
      duplicates,
      pageTexts,
    }
  }
}
