"use client";

import { useEffect, useMemo, useState } from "react";

type Theme = {
  name: string;
  count: number;
  positive: number;
  negative: number;
  neutral: number;
  recentCount: number;
};

type Feedback = {
  id: number;
  customerName: string;
  feedback: string;
  theme: string | null;
  sentiment: string | null;
  createdAt: string;
};

export default function ThemeTrends() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadThemes = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/themes");

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load theme trends");
        }

        setThemes(data.themes || []);
        setFeedbacks(data.feedbacks || []);
      } catch (error) {
        console.error("Failed to load theme trends:", error);
        setError("Failed to load theme trends.");
      } finally {
        setLoading(false);
      }
    };

    loadThemes();
  }, []);

  const maxCount = Math.max(
    ...themes.map((item) => item.count),
    1
  );

  const totalFeedback = themes.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const selectedFeedback = useMemo(() => {
    if (!selectedTheme) return [];

    return feedbacks.filter(
      (item) => (item.theme || "Other") === selectedTheme
    );
  }, [selectedTheme, feedbacks]);

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Theme Trends
          </h1>

          <p className="mt-2 text-gray-500">
            Understand the most common topics in customer feedback
            using AI-powered theme analysis.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid gap-5 md:grid-cols-3">

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-gray-500">
              Total Classified Feedback
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {totalFeedback}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-gray-500">
              Active Themes
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {themes.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-gray-500">
              Top Theme
            </p>

            <p className="mt-2 text-3xl font-bold text-gray-900">
              {themes[0]?.name || "None"}
            </p>
          </div>

        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-gray-500">
              Loading theme trends...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <p className="font-medium text-red-700">
              {error}
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && themes.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-gray-800">
              No theme data available
            </h2>

            <p className="mt-2 text-gray-500">
              Add customer feedback and let AI classify it into
              different themes.
            </p>
          </div>
        )}

        {/* Theme List */}
        {!loading && !error && themes.length > 0 && (
          <div className="rounded-2xl bg-white p-6 shadow-sm">

            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                AI-Identified Themes
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Click a theme to view the customer feedback associated
                with it.
              </p>
            </div>

            <div className="space-y-6">

              {themes.map((item) => {
                const percentage =
                  totalFeedback > 0
                    ? Math.round(
                        (item.count / totalFeedback) * 100
                      )
                    : 0;

                return (
                  <button
                    key={item.name}
                    onClick={() => setSelectedTheme(item.name)}
                    className="block w-full rounded-xl border border-gray-200 p-5 text-left transition hover:border-gray-400 hover:shadow-sm"
                  >

                    {/* Theme Header */}
                    <div className="flex items-center justify-between">

                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {item.count === 1
                            ? "1 customer feedback"
                            : `${item.count} customer feedbacks`}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900">
                          {item.count}
                        </p>

                        <p className="text-xs text-gray-500">
                          {percentage}%
                        </p>
                      </div>

                    </div>

                    {/* Progress Bar */}
                    <div className="mt-4 h-4 w-full overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-4 rounded-full bg-blue-600"
                        style={{
                          width: `${(item.count / maxCount) * 100}%`,
                        }}
                      />
                    </div>

                    {/* Sentiment Breakdown */}
                    <div className="mt-5 grid grid-cols-3 gap-3">

                      <div className="rounded-lg bg-green-50 p-3 text-center">
                        <p className="text-xs text-green-600">
                          Positive
                        </p>

                        <p className="mt-1 text-lg font-bold text-green-700">
                          {item.positive}
                        </p>
                      </div>

                      <div className="rounded-lg bg-red-50 p-3 text-center">
                        <p className="text-xs text-red-600">
                          Negative
                        </p>

                        <p className="mt-1 text-lg font-bold text-red-700">
                          {item.negative}
                        </p>
                      </div>

                      <div className="rounded-lg bg-gray-100 p-3 text-center">
                        <p className="text-xs text-gray-600">
                          Neutral
                        </p>

                        <p className="mt-1 text-lg font-bold text-gray-700">
                          {item.neutral}
                        </p>
                      </div>

                    </div>

                    {/* Recent */}
                    <p className="mt-4 text-xs text-gray-500">
                      {item.recentCount} feedback
                      {item.recentCount === 1 ? "" : "s"} in
                      the last 7 days
                    </p>

                  </button>
                );
              })}

            </div>
          </div>
        )}

        {/* Selected Theme Details */}
        {selectedTheme && (
          <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">

            <div className="mb-6 flex items-center justify-between">

              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {selectedTheme} Feedback
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Customer feedback classified under this theme.
                </p>
              </div>

              <button
                onClick={() => setSelectedTheme(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>

            </div>

            {selectedFeedback.length === 0 ? (
              <p className="text-gray-500">
                No feedback found for this theme.
              </p>
            ) : (
              <div className="space-y-4">

                {selectedFeedback.slice(0, 10).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-gray-200 p-4"
                  >

                    <div className="flex items-center justify-between">

                      <div>
                        <p className="font-semibold text-gray-900">
                          {item.customerName}
                        </p>

                        <p className="text-xs text-gray-500">
                          {new Date(
                            item.createdAt
                          ).toLocaleDateString()}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.sentiment === "Positive"
                            ? "bg-green-100 text-green-700"
                            : item.sentiment === "Negative"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {item.sentiment || "Neutral"}
                      </span>

                    </div>

                    <p className="mt-3 text-sm leading-6 text-gray-700">
                      {item.feedback}
                    </p>

                  </div>
                ))}

              </div>
            )}

          </div>
        )}

      </div>
    </main>
  );
}