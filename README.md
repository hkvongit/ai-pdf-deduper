# PDF Duplicate Page Analyzer

A full-stack application that detects duplicate pages in PDF documents using OpenAI's Vision API. The system analyzes page content visually and semantically to identify duplicates with high accuracy.

## Prerequisites

- **Node.js**: v24 or higher
- **npm** or **pnpm**
- **OpenAI API Key**: Required for the vision-based analysis

## Project Structure

- `frontend/`: Next.js v16 application
- `backend/`: AdonisJS API server
- `docs/`: Project documentation and plans

---

## 🚀 Getting Started

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy `.env.example` to `.env`
   - Add your OpenAI API key and optional configuration:
   ```env
   OPENAI_API_KEY=your_key_here
   OPENAI_MODEL=gpt-4o-mini # Optional: Default to gpt-4o-mini // for large files use gpt-4o
   MAX_TOKENS=4096 # Optional: Default to 4096 // increase this as per the file size
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```
   The API will be available at `http://localhost:3333`.

### 2. Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`.

---

## 🧪 API Testing with Bruno

This project includes a collection of API tests using [Bruno](https://www.usebruno.com/).

1. Open the Bruno application.
2. Click **Open Collection**.
3. Select the `backend/api-tests` folder in this repository.
4. You will see the `Analyze PDF` collection.
5. To run the "Upload Valid PDF" test:
   - Ensure your backend server is running.
   - You may need to provide a sample PDF file in `backend/api-tests/test-files/`.
   - Click the "Run" button (play icon).

---

## 🛠 Tech Stack

- **Frontend**: Next.js 16, Tailwind CSS, TypeScript
- **Backend**: AdonisJS, OpenAI Vision API, pdf-to-img
- **Testing**: Bruno (API), default AdonisJS tests

## Features

- **AI-Powered Detection**: Uses OpenAI's Vision API to extract and compare text/content from PDF pages.
- **Accurate Results**: Identifies duplicates even with minor visual differences if the content is identical.
- **Detailed Reporting**: clearly indicates which pages are duplicates of others.
