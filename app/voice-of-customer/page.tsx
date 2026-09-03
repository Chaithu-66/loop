"use client";

import { useEffect, useState } from "react";
import jsPDF from "jspdf";

type Report = {
  id: number;
  title: string;
  periodStart: string;
  periodEnd: string;
  content: string;
  createdAt: string;
};

export default function VoiceOfCustomerPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingReports, setLoadingReports] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const today = new Date();

    const end = today.toISOString().split("T")[0];

    const startDate = new Date();
    startDate.setDate(today.getDate() - 30);

    const start = startDate.toISOString().split("T")[0];

    setPeriodStart(start);
    setPeriodEnd(end);

    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const response = await fetch("/api/reports");

      if (!response.ok) {
        throw new Error("Failed to load reports");
      }

      const data = await response.json();

      setReports(data.reports || []);

      if (data.reports?.length > 0) {
        setSelectedReport(data.reports[0]);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load saved reports");
    } finally {
      setLoadingReports(false);
    }
  };

  const generateReport = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          periodStart,
          periodEnd,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate report");
      }

      setSuccess(
        `Report generated successfully from ${data.feedbackCount} feedback items.`
      );

      setSelectedReport(data.report);

      await loadReports();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate report"
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    if (!selectedReport) return;

    setDownloading(true);

    try {
      const doc = new jsPDF();

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      const margin = 15;
      const contentWidth = pageWidth - margin * 2;

      let y = 20;

      // Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);

      doc.text(selectedReport.title, margin, y);

      y += 10;

      // Period
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);

      const periodText =
        `Period: ${new Date(
          selectedReport.periodStart
        ).toLocaleDateString()} - ` +
        `${new Date(
          selectedReport.periodEnd
        ).toLocaleDateString()}`;

      doc.text(periodText, margin, y);

      y += 6;

      // Created date
      doc.text(
        `Generated: ${new Date(
          selectedReport.createdAt
        ).toLocaleString()}`,
        margin,
        y
      );

      y += 12;

      // Divider
      doc.line(margin, y, pageWidth - margin, y);

      y += 10;

      // Report content
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);

      const lines = doc.splitTextToSize(
        selectedReport.content,
        contentWidth
      );

      for (const line of lines) {
        if (y > pageHeight - 20) {
          doc.addPage();
          y = 20;
        }

        doc.text(line, margin, y);
        y += 6;
      }

      const filename =
        selectedReport.title
          .replace(/[^a-z0-9]+/gi, "-")
          .replace(/^-+|-+$/g, "")
          .toLowerCase() || "voc-report";

      doc.save(`${filename}.pdf`);
    } catch (err) {
      console.error("PDF DOWNLOAD ERROR:", err);
      setError("Failed to download PDF");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Voice-of-Customer
          </h1>

          <p className="mt-2 text-slate-600">
            Generate AI-powered customer feedback reports using actual
            workspace data.
          </p>
        </div>

        {/* Generate Report Card */}
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">
            Generate New Report
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select a reporting period and generate a Voice-of-Customer
            analysis.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">

            {/* Start Date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Start Date
              </label>

              <input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                End Date
              </label>

              <input
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            {/* Generate Button */}
            <div className="flex items-end">
              <button
                onClick={generateReport}
                disabled={
                  loading ||
                  !periodStart ||
                  !periodEnd
                }
                className="w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {loading
                  ? "Generating..."
                  : "Generate VoC Report"}
              </button>
            </div>
          </div>

          {success && (
            <div className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-700">
              {success}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-4">

          {/* Saved Reports */}
          <div className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-1">
            <h2 className="text-lg font-semibold text-slate-900">
              Saved Reports
            </h2>

            {loadingReports ? (
              <p className="mt-4 text-sm text-slate-500">
                Loading reports...
              </p>
            ) : reports.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No reports generated yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {reports.map((report) => (
                  <button
                    key={report.id}
                    onClick={() => setSelectedReport(report)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      selectedReport?.id === report.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <p className="font-medium text-slate-900">
                      {report.title}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(
                        report.createdAt
                      ).toLocaleString()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Report */}
          <div className="rounded-2xl bg-white p-6 shadow-sm lg:col-span-3">

            {!selectedReport ? (
              <div className="flex min-h-[400px] items-center justify-center text-center">
                <div>
                  <div className="text-5xl">📊</div>

                  <h2 className="mt-4 text-xl font-semibold text-slate-900">
                    No Report Selected
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    Generate a report to see your Voice-of-Customer
                    insights here.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Report Header */}
                <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-start md:justify-between">

                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">
                      {selectedReport.title}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                      Period:{" "}
                      {new Date(
                        selectedReport.periodStart
                      ).toLocaleDateString()}{" "}
                      –{" "}
                      {new Date(
                        selectedReport.periodEnd
                      ).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Download PDF Button */}
                  <button
                    onClick={downloadPDF}
                    disabled={downloading}
                    className="rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {downloading
                      ? "Preparing PDF..."
                      : "Download PDF"}
                  </button>
                </div>

                {/* Report Content */}
                <article className="whitespace-pre-wrap leading-7 text-slate-700">
                  {selectedReport.content}
                </article>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}