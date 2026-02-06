import type { Metadata } from "next";
import "./globals.css"; // Import Tailwind CSS styles

// Metadata for the page - used for SEO and browser tab title
export const metadata: Metadata = {
  title: "PDF Duplicate Analyzer",
  description:
    "Upload a PDF to find duplicate pages using hash and OCR comparison",
};

// Root layout component that wraps all pages
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode; // Child components to render inside the layout
}>) {
  return (
    // HTML root element with language set to English
    <html lang="en">
      {/* Body with Tailwind classes for padding and font */}
      <body className="p-6 font-sans bg-gray-50 min-h-screen">{children}</body>
    </html>
  );
}
