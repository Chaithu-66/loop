"use client";

import { useEffect, useState } from "react";

type UserRole = "ADMIN" | "ANALYST" | "VIEWER" | "";

type Feedback = {
  id: number;
  customerName: string;
  feedback: string;
  sentiment: string | null;
  theme: string | null;
  status: string;
  createdAt: string;
};

export default function Inbox() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [search, setSearch] = useState("");
  const [sentiment, setSentiment] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<UserRole>("");
  const [userLoaded, setUserLoaded] = useState(false);

  const limit = 5;

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/me", {
          cache: "no-store",
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          setUserRole("");
          setUserLoaded(true);
          return;
        }

        const role = data.user?.role;

        if (role === "ADMIN") {
          setUserRole("ADMIN");
        } else if (role === "ANALYST") {
          setUserRole("ANALYST");
        } else if (role === "VIEWER") {
          setUserRole("VIEWER");
        } else {
          setUserRole("");
        }

        setUserLoaded(true);
      } catch {
        setUserRole("");
        setUserLoaded(true);
      }
    }

    loadUser();
  }, []);

  useEffect(() => {
    if (!userLoaded) return;

    async function loadFeedback() {
      try {
        setLoading(true);

        const params = new URLSearchParams();

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (sentiment) {
          params.set("sentiment", sentiment);
        }

        if (status) {
          params.set("status", status);
        }

        params.set("page", String(page));
        params.set("limit", String(limit));

        const response = await fetch(
          `/api/feedback?${params.toString()}`,
          {
            cache: "no-store",
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setFeedbacks([]);
          setTotalPages(1);
          return;
        }

        setFeedbacks(data.feedbacks || []);
        setTotalPages(data.totalPages || 1);
      } catch {
        setFeedbacks([]);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    }

    loadFeedback();
  }, [userLoaded, page, sentiment, status]);

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPage(1);
  }

  async function updateStatus(id: number, newStatus: string) {
    if (userRole === "VIEWER") {
      alert("Viewer accounts are read-only.");
      return;
    }

    if (userRole !== "ADMIN" && userRole !== "ANALYST") {
      alert("You do not have permission to update feedback.");
      return;
    }

    try {
      const response = await fetch("/api/feedback", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          id,
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Failed to update status.");
        return;
      }

      setFeedbacks((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, status: newStatus }
            : item
        )
      );
    } catch {
      alert("Failed to update status.");
    }
  }

  function clearFilters() {
    setSearch("");
    setSentiment("");
    setStatus("");
    setPage(1);
  }

  if (!userLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="rounded-xl bg-white p-8 text-center shadow">
          <p className="text-gray-600">
            Loading user permissions...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100">
      <header className="bg-white px-8 py-5 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">
          LOOP
        </h1>

        <p className="text-sm text-gray-500">
          AI Customer Feedback Intelligence
        </p>
      </header>

      <section className="p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              Feedback Inbox
            </h2>

            <p className="mt-2 text-gray-500">
              Search, filter and manage customer feedback.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-700">
                Role: {userRole || "Unknown"}
              </span>

              {userRole === "VIEWER" && (
                <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                  Read Only
                </span>
              )}

              {userRole === "ADMIN" && (
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  Full Access
                </span>
              )}

              {userRole === "ANALYST" && (
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                  Analyst Access
                </span>
              )}
            </div>
          </div>

          <a
            href="/dashboard"
            className="rounded-lg bg-blue-600 px-5 py-3 text-center font-semibold text-white hover:bg-blue-700"
          >
            Dashboard
          </a>
        </div>

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 gap-4 md:grid-cols-4"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search feedback..."
              className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={sentiment}
              onChange={(e) => {
                setSentiment(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-300 px-4 py-3"
            >
              <option value="">All Sentiments</option>
              <option value="Positive">Positive</option>
              <option value="Negative">Negative</option>
              <option value="Neutral">Neutral</option>
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-300 px-4 py-3"
            >
              <option value="">All Statuses</option>
              <option value="NEW">NEW</option>
              <option value="REVIEWED">REVIEWED</option>
              <option value="ACTIONED">ACTIONED</option>
            </select>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Search
              </button>

              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-gray-300 px-4 py-3 font-semibold text-gray-700 hover:bg-gray-100"
              >
                Clear
              </button>
            </div>
          </form>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl bg-white shadow">
          {loading ? (
            <div className="p-8 text-center text-gray-500">
              Loading feedback...
            </div>
          ) : feedbacks.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No feedback found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Customer
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Feedback
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Sentiment
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Status
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Date
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {feedbacks.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900">
                          {item.customerName}
                        </p>
                      </td>

                      <td className="max-w-md px-6 py-4 text-gray-600">
                        {item.feedback}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-2">
                          <span
                            className={`w-fit rounded-full px-3 py-1 text-sm font-semibold ${
                              item.sentiment === "Positive"
                                ? "bg-green-100 text-green-700"
                                : item.sentiment === "Negative"
                                ? "bg-red-100 text-red-700"
                                : item.sentiment === "Neutral"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {item.sentiment || "Not analyzed"}
                          </span>

                          <span className="w-fit rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                            {item.theme || "No theme"}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {userRole === "ADMIN" ||
                        userRole === "ANALYST" ? (
                          <select
                            value={item.status || "NEW"}
                            onChange={(e) =>
                              updateStatus(
                                item.id,
                                e.target.value
                              )
                            }
                            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                              item.status === "NEW"
                                ? "border-blue-200 bg-blue-50 text-blue-700"
                                : item.status === "REVIEWED"
                                ? "border-yellow-200 bg-yellow-50 text-yellow-700"
                                : item.status === "ACTIONED"
                                ? "border-green-200 bg-green-50 text-green-700"
                                : "border-gray-200 bg-gray-50 text-gray-700"
                            }`}
                          >
                            <option value="NEW">NEW</option>
                            <option value="REVIEWED">
                              REVIEWED
                            </option>
                            <option value="ACTIONED">
                              ACTIONED
                            </option>
                          </select>
                        ) : (
                          <span className="inline-block rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-700">
                            {item.status || "NEW"}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(
                          item.createdAt
                        ).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!loading && feedbacks.length > 0 && (
          <div className="mt-6 flex items-center justify-between rounded-xl bg-white p-4 shadow">
            <button
              onClick={() =>
                setPage((current) =>
                  Math.max(current - 1, 1)
                )
              }
              disabled={page === 1}
              className="rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>

            <p className="text-sm font-medium text-gray-600">
              Page {page} of {totalPages}
            </p>

            <button
              onClick={() =>
                setPage((current) =>
                  Math.min(current + 1, totalPages)
                )
              }
              disabled={page === totalPages}
              className="rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
