"use client";

import { useState } from "react";

type ImportResult = {
  message?: string;
  imported?: number;
  failed?: number;
  totalRows?: number;
  failedRows?: Array<{
    row: number;
    reason: string;
  }>;
  error?: string;
};

export default function ImportFeedback() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleUpload = async () => {
    if (!file) {
      alert("Please select a CSV file first.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/feedback/import", {
        method: "POST",
        body: formData,
      });

      const data: ImportResult = await response.json();

      setResult(data);

      if (!response.ok) {
        alert(data.error || "CSV upload failed.");
        return;
      }

      alert(
        `CSV import completed!\n\nImported: ${data.imported ?? 0}\nFailed: ${data.failed ?? 0}`
      );
    } catch (error) {
      console.error("UPLOAD ERROR:", error);

      setResult({
        error: "Something went wrong while uploading the CSV.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Import Customer Feedback
        </h1>

        <p className="mt-2 text-gray-500">
          Upload a CSV file to automatically analyze and import customer
          feedback.
        </p>

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <label className="block text-sm font-semibold text-gray-700">
            Select CSV File
          </label>

          <input
            type="file"
            accept=".csv"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null);
              setResult(null);
            }}
            className="mt-3 block w-full rounded-lg border border-gray-300 p-3 text-sm"
          />

          {file && (
            <p className="mt-3 text-sm text-gray-600">
              Selected file: <strong>{file.name}</strong>
            </p>
          )}

          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {loading ? "Importing..." : "Upload CSV"}
          </button>
        </div>

        <div className="mt-6 rounded-xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-gray-900">
            CSV Format
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Your CSV file must contain these columns:
          </p>

          <div className="mt-4 rounded-lg bg-gray-100 p-4 font-mono text-sm">
            customerName,feedback
            <br />
            Rahul,The application is easy to use
            <br />
            Priya,Payment failed several times
            <br />
            Arun,The dashboard is very slow
          </div>
        </div>

        {result && !result.error && (
          <div className="mt-6 rounded-xl bg-white p-6 shadow">
            <h2 className="text-xl font-bold text-gray-900">
              Import Result
            </h2>

            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-gray-100 p-4 text-center">
                <p className="text-sm text-gray-500">Total Rows</p>
                <p className="mt-1 text-2xl font-bold">
                  {result.totalRows ?? 0}
                </p>
              </div>

              <div className="rounded-lg bg-gray-100 p-4 text-center">
                <p className="text-sm text-gray-500">Imported</p>
                <p className="mt-1 text-2xl font-bold text-green-600">
                  {result.imported ?? 0}
                </p>
              </div>

              <div className="rounded-lg bg-gray-100 p-4 text-center">
                <p className="text-sm text-gray-500">Failed</p>
                <p className="mt-1 text-2xl font-bold text-red-600">
                  {result.failed ?? 0}
                </p>
              </div>
            </div>

            {result.failedRows && result.failedRows.length > 0 && (
              <div className="mt-5">
                <h3 className="font-semibold text-gray-800">
                  Failed Rows
                </h3>

                <div className="mt-2 space-y-2">
                  {result.failedRows.map((item) => (
                    <div
                      key={item.row}
                      className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                    >
                      Row {item.row}: {item.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {result?.error && (
          <div className="mt-6 rounded-xl bg-red-50 p-5 text-red-700">
            <strong>Error:</strong> {result.error}
          </div>
        )}
      </div>
    </main>
  );
}