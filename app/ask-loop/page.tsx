"use client";

import { FormEvent, useState } from "react";

type Source = {
  id: number;
  customerName: string;
  feedback: string;
  sentiment: string | null;
  theme: string | null;
  channel: string | null;
  createdAt: string;
};

export default function AskLoop() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const askQuestion = async (event: FormEvent) => {
    event.preventDefault();

    if (!question.trim()) {
      setError("Please enter a question.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setAnswer("");
      setSources([]);

      const response = await fetch("/api/ask-loop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: question.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to ask LOOP");
      }

      setAnswer(data.answer || "");
      setSources(data.sources || []);
    } catch (error) {
      console.error("Ask LOOP error:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const exampleQuestions = [
    "What are the main problems customers are facing?",
    "Why are customers unhappy?",
    "What are customers saying about billing?",
    "Which themes have the most negative feedback?",
  ];

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Ask LOOP
          </h1>

          <p className="mt-2 text-gray-500">
            Ask questions about your customer feedback and get
            AI-powered answers grounded in your workspace data.
          </p>
        </div>

        {/* Question Box */}
        <div className="rounded-2xl bg-white p-6 shadow-sm">

          <form onSubmit={askQuestion}>

            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Ask a question
            </label>

            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Example: What are the main problems customers are facing?"
              rows={4}
              className="w-full rounded-xl border border-gray-300 p-4 text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "LOOP is thinking..." : "Ask LOOP"}
              </button>
            </div>

          </form>

          {/* Example Questions */}
          <div className="mt-6">
            <p className="mb-3 text-sm font-semibold text-gray-700">
              Try asking:
            </p>

            <div className="flex flex-wrap gap-2">
              {exampleQuestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuestion(item)}
                  className="rounded-full border border-gray-300 px-4 py-2 text-sm text-gray-600 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="font-medium text-red-700">
              {error}
            </p>
          </div>
        )}

        {/* Answer */}
        {answer && (
          <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm">

            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-xl">
                🤖
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  LOOP's Answer
                </h2>

                <p className="text-sm text-gray-500">
                  Based on customer feedback in your workspace
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 p-5">
              <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
                {answer}
              </p>
            </div>

          </div>
        )}

        {/* Sources */}
        {sources.length > 0 && (
          <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm">

            <div className="mb-5">
              <h2 className="text-xl font-bold text-gray-900">
                Supporting Feedback
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Feedback items used as evidence for LOOP's answer.
              </p>
            </div>

            <div className="space-y-4">

              {sources.map((source) => (
                <div
                  key={source.id}
                  className="rounded-xl border border-gray-200 p-5"
                >

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <p className="font-semibold text-gray-900">
                        {source.customerName}
                      </p>

                      <p className="text-xs text-gray-500">
                        Feedback #{source.id} •{" "}
                        {new Date(
                          source.createdAt
                        ).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex gap-2">

                      {source.sentiment && (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            source.sentiment === "Positive"
                              ? "bg-green-100 text-green-700"
                              : source.sentiment === "Negative"
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {source.sentiment}
                        </span>
                      )}

                      {source.theme && (
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                          {source.theme}
                        </span>
                      )}

                    </div>

                  </div>

                  <p className="mt-3 text-sm leading-6 text-gray-700">
                    {source.feedback}
                  </p>

                  {source.channel && (
                    <p className="mt-3 text-xs text-gray-500">
                      Channel: {source.channel}
                    </p>
                  )}

                </div>
              ))}

            </div>

          </div>
        )}

      </div>
    </main>
  );
}