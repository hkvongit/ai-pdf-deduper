"use client"; // Enable client-side interactivity for this component

import { useState, FormEvent, ChangeEvent } from "react";

// Type definition for a single duplicate entry from the API
interface Duplicate {
  page: number; // The duplicate page number
  duplicateOf: number; // The page it duplicates
  method: "ai"; // Detection method used
}

// Type definition for analysis statistics
interface AnalysisStats {
  aiDuplicates: number; // Count of duplicates detected by AI
  uniquePages: number; // Count of unique pages
}

// Type definition for successful API response
interface AnalysisResult {
  success: true;
  totalPages: number;
  duplicates: Duplicate[];
  stats: AnalysisStats;
  message: string;
}

// Type definition for error API response
interface AnalysisError {
  success: false;
  error: string;
  details?: unknown;
}

// Union type for all possible API responses
type ApiResponse = AnalysisResult | AnalysisError;

// Maximum file size allowed (20MB in bytes)
const MAX_FILE_SIZE = 20 * 1024 * 1024;

// Backend API URL - can be configured via environment variable
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

export default function Home() {
  // State for the selected PDF file
  const [file, setFile] = useState<File | null>(null);

  // State for loading indicator during API call
  const [isLoading, setIsLoading] = useState(false);

  // State for storing successful analysis results
  const [result, setResult] = useState<AnalysisResult | null>(null);

  // State for storing error messages
  const [error, setError] = useState<string | null>(null);

  /**
   * Handle file input change event
   * Validates the selected file and updates state
   */
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    // Clear previous results and errors when new file is selected
    setResult(null);
    setError(null);

    // Get the selected file from the input
    const selectedFile = e.target.files?.[0];

    // If no file selected, clear the file state
    if (!selectedFile) {
      setFile(null);
      return;
    }

    // Validate file type - must be PDF
    if (selectedFile.type !== "application/pdf") {
      setError("Please select a PDF file");
      setFile(null);
      return;
    }

    // Validate file size - must be under 20MB
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File size must be less than 20MB");
      setFile(null);
      return;
    }

    // File is valid, update state
    setFile(selectedFile);
  };

  /**
   * Handle form submission
   * Sends the PDF to the backend API for analysis
   */
  const handleSubmit = async (e: FormEvent) => {
    // Prevent default form submission behavior
    e.preventDefault();

    // Guard: ensure file is selected
    if (!file) {
      setError("Please select a PDF file");
      return;
    }

    // Set loading state and clear previous results/errors
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Create FormData object for multipart/form-data request
      const formData = new FormData();
      formData.append("pdf", file); // 'pdf' is the field name expected by backend

      // Send POST request to the analyze endpoint
      const response = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        body: formData,
        // Note: Don't set Content-Type header - browser sets it automatically
        // with the correct boundary for multipart/form-data
      });

      // Parse JSON response
      const data: ApiResponse = await response.json();

      // Check if analysis was successful
      if (data.success) {
        // Store successful result
        setResult(data);
      } else {
        // Store error message from API
        setError(data.error);
      }
    } catch (err) {
      // Handle network errors or other exceptions
      console.error("API Error:", err);
      setError(
        "Failed to connect to the server. Please ensure the backend is running."
      );
    } finally {
      // Always clear loading state when done
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Page header */}
      <h1 className="text-3xl font-bold text-gray-800 mb-2">
        PDF Duplicate Page Analyzer
      </h1>
      <p className="text-gray-600 mb-6">Upload a PDF to find duplicate pages</p>

      {/* Divider */}
      <hr className="border-gray-300 mb-6" />

      {/* File upload form */}
      <form onSubmit={handleSubmit} className="mb-6">
        {/* File input section */}
        <div className="mb-4">
          <label
            htmlFor="pdf-input"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Select PDF file:
          </label>
          <input
            id="pdf-input"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            disabled={isLoading} // Disable during analysis
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
          />
        </div>

        {/* Display selected file name and size */}
        {file && (
          <p className="text-sm text-gray-600 mb-4">
            Selected: <span className="font-medium">{file.name}</span> (
            {(file.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}

        {/* Submit button - disabled if no file or loading */}
        <button
          type="submit"
          disabled={!file || isLoading}
          className="px-4 py-2 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? "Analyzing..." : "Analyze PDF"}
        </button>
      </form>

      {/* Divider */}
      <hr className="border-gray-300 mb-6" />

      {/* Loading indicator */}
      {isLoading && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded mb-4">
          <p className="text-blue-700 font-medium">
            Analyzing PDF... This may take a moment for large files.
          </p>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded mb-4">
          <p className="text-red-700">
            <span className="font-bold">Error:</span> {error}
          </p>
        </div>
      )}

      {/* Results display - only shown when we have results */}
      {result && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Analysis Results
          </h2>

          {/* Summary message from API */}
          <p className="text-lg font-medium text-green-700 mb-6 p-3 bg-green-50 rounded">
            {result.message}
          </p>

          {/* Statistics section */}
          <h3 className="text-xl font-semibold text-gray-700 mb-3">
            Statistics
          </h3>
          <ul className="list-disc list-inside space-y-1 text-gray-600 mb-6">
            <li>
              Total Pages:{" "}
              <span className="font-medium">{result.totalPages}</span>
            </li>
            <li>
              Unique Pages:{" "}
              <span className="font-medium">{result.stats.uniquePages}</span>
            </li>
            <li>
              AI Duplicates:{" "}
              <span className="font-medium">{result.stats.aiDuplicates}</span>
            </li>
          </ul>

          {/* Duplicates table - only shown if duplicates exist */}
          {result.duplicates.length > 0 && (
            <>
              <h3 className="text-xl font-semibold text-gray-700 mb-3">
                Duplicate Pages
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 px-4 py-2 text-left font-semibold">
                        Duplicate Page
                      </th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-semibold">
                        Original Page
                      </th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-semibold">
                        Detection Method
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Map through each duplicate and create a table row */}
                    {result.duplicates.map((dup, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-2">
                          {dup.page}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          {dup.duplicateOf}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <span className="px-2 py-1 rounded text-sm bg-purple-100 text-purple-700">
                            AI Analysis
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Message when no duplicates found */}
          {result.duplicates.length === 0 && (
            <p className="text-gray-600 italic">
              No duplicate pages were found in this PDF.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
