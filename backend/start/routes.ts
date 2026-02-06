/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'

// Lazy-load the PdfController for better performance
const PdfController = () => import('#controllers/pdf_controller')

// Health check endpoint
router.get('/', async () => {
  return {
    status: 'ok',
    service: 'PDF Duplicate Analyzer API',
    version: '1.0.0',
  }
})

// API routes group
router
  .group(() => {
    // POST /api/analyze - Upload PDF and analyze for duplicate pages
    // Accepts: multipart/form-data with 'pdf' file field
    // Returns: JSON with duplicate analysis results
    router.post('/analyze', [PdfController, 'analyze'])
  })
  .prefix('/api')
