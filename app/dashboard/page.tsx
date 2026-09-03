"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  workspaceId: number;
};

type Feedback = {
  id: number;
  customerName: string;
  feedback: string;
  sentiment: string | null;
  theme: string | null;
  status: string;
  createdAt: string;
};

type SentimentChartItem = {
  name: string;
  count: number;
};

type ThemeChartItem = {
  name: string;
  count: number;
};

type VolumeChartItem = {
  date: string;
  count: number;
};

export default function Dashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLoading, setUserLoading] = useState(true);

  // =========================
  // LOAD CURRENT USER
  // =========================

  useEffect(() => {
  const loadUser = async () => {
    try {
      const response = await fetch("/api/me");

      if (!response.ok) {
        console.error("Failed to load current user");
        return;
      }

      const data = await response.json();

      if (data.user) {
        setUser(data.user);
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setUserLoading(false);
    }
  };

  loadUser();
}, []);

  // =========================
  // LOAD FEEDBACK
  // =========================

  useEffect(() => {
    const loadFeedback = async () => {
      try {
        const response = await fetch("/api/feedback?limit=200");
        const data = await response.json();

        if (response.ok) {
          setFeedbacks(data.feedbacks || []);
        }
      } catch (error) {
        console.error("Failed to load feedback:", error);
      } finally {
        setLoading(false);
      }
    };

    loadFeedback();
  }, []);

  // =========================
  // STATISTICS
  // =========================

  const totalFeedback = feedbacks.length;

  const positive = feedbacks.filter(
    (item) => item.sentiment === "Positive"
  ).length;

  const negative = feedbacks.filter(
    (item) => item.sentiment === "Negative"
  ).length;

  const neutral = feedbacks.filter(
    (item) => item.sentiment === "Neutral"
  ).length;

  const analyzedFeedback = positive + negative + neutral;

  const positivePercentage =
    analyzedFeedback > 0
      ? Math.round((positive / analyzedFeedback) * 100)
      : 0;

  const negativePercentage =
    analyzedFeedback > 0
      ? Math.round((negative / analyzedFeedback) * 100)
      : 0;

  const neutralPercentage =
    analyzedFeedback > 0
      ? Math.round((neutral / analyzedFeedback) * 100)
      : 0;

  // =========================
  // SENTIMENT CHART
  // =========================

  const sentimentData: SentimentChartItem[] = [
    {
      name: "Positive",
      count: positive,
    },
    {
      name: "Negative",
      count: negative,
    },
    {
      name: "Neutral",
      count: neutral,
    },
  ];

  // =========================
  // THEME CHART
  // =========================

  const themeCounts: Record<string, number> = {};

  feedbacks.forEach((item) => {
    const theme = item.theme || "Other";

    themeCounts[theme] = (themeCounts[theme] || 0) + 1;
  });

  const themeData: ThemeChartItem[] = Object.entries(themeCounts)
    .map(([name, count]) => ({
      name,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // =========================
  // FEEDBACK VOLUME OVER TIME
  // =========================

  const volumeCounts: Record<string, number> = {};

  feedbacks.forEach((item) => {
    const date = new Date(item.createdAt);

    const formattedDate = date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });

    volumeCounts[formattedDate] =
      (volumeCounts[formattedDate] || 0) + 1;
  });

  const volumeData: VolumeChartItem[] = Object.entries(volumeCounts)
    .map(([date, count]) => ({
      date,
      count,
    }))
    .reverse();

  // =========================
  // LOGOUT
  // =========================

  const handleLogout = async () => {
    try {
      await fetch("/api/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    router.push("/");
  };

  return (
    <main className="min-h-screen bg-gray-100">
      {/* =========================
          HEADER
      ========================= */}

      <header className="flex items-center justify-between bg-white px-8 py-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            LOOP
          </h1>

          <p className="text-sm text-gray-500">
            AI Customer Feedback Intelligence
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
        >
          Logout
        </button>
      </header>

      {/* =========================
          NAVIGATION
      ========================= */}

      <nav className="bg-gray-900 px-8 py-3">
        <div className="flex flex-wrap gap-6">
          {/* Dashboard - Everyone */}
          <button
            onClick={() => router.push("/dashboard")}
            className="font-medium text-white hover:text-blue-300"
          >
            Dashboard
          </button>

          {/* Add Feedback - ADMIN + ANALYST */}
          {(user?.role === "ADMIN" ||
            user?.role === "ANALYST") && (
            <button
              onClick={() => router.push("/feedback")}
              className="font-medium text-white hover:text-blue-300"
            >
              Add Feedback
            </button>
          )}

          {/* Feedback Inbox - Everyone */}
          <button
            onClick={() => router.push("/inbox")}
            className="font-medium text-white hover:text-blue-300"
          >
            Feedback Inbox
          </button>

          {/* Import CSV - ADMIN + ANALYST */}
          {(user?.role === "ADMIN" ||
            user?.role === "ANALYST") && (
            <button
              onClick={() => router.push("/feedback/import")}
              className="font-medium text-white hover:text-blue-300"
            >
              Import CSV
            </button>
          )}

          {/* Simulated Channels - ADMIN + ANALYST */}
          {(user?.role === "ADMIN" ||
            user?.role === "ANALYST") && (
            <button
              onClick={() => router.push("/feedback/simulate")}
              className="font-medium text-white hover:text-blue-300"
            >
              Simulated Channels
            </button>
          )}

          {/* Theme Trends - Everyone */}
          <button
            onClick={() => router.push("/theme-trends")}
            className="font-medium text-white hover:text-blue-300"
          >
            Theme Trends
          </button>

          {/* Ask LOOP - Everyone */}
          <button
            onClick={() => router.push("/ask-loop")}
            className="font-medium text-white hover:text-blue-300"
          >
            Ask LOOP
          </button>

          {/* Voice of Customer - Everyone */}
          <button
            onClick={() => router.push("/voice-of-customer")}
            className="font-medium text-white hover:text-blue-300"
          >
            Voice of Customer
          </button>

          {/* Members - ADMIN ONLY */}
          {user?.role === "ADMIN" && (
            <button
              onClick={() => router.push("/members")}
              className="font-medium text-white hover:text-blue-300"
            >
              Members
            </button>
          )}
        </div>
      </nav>

      {/* =========================
          DASHBOARD
      ========================= */}

      <section className="p-8">
        <h2 className="text-3xl font-bold text-gray-900">
          Dashboard
        </h2>

        <p className="mt-2 text-gray-500">
          Customer feedback analytics and AI-powered insights.
        </p>

        {/* =========================
            ROLE BADGE
        ========================= */}

        {!userLoading && user && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2">
            <span className="text-sm font-medium text-blue-700">
              Role:
            </span>

            <span className="text-sm font-bold text-blue-900">
              {user.role}
            </span>
          </div>
        )}

        {/* =========================
            STATISTICS
        ========================= */}

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* Total */}

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-sm text-gray-500">
              Total Feedback
            </p>

            <h3 className="mt-2 text-3xl font-bold text-gray-900">
              {totalFeedback}
            </h3>
          </div>

          {/* Positive */}

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-sm text-gray-500">
              Positive
            </p>

            <h3 className="mt-2 text-3xl font-bold text-green-600">
              {positive}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {positivePercentage}% of analyzed feedback
            </p>
          </div>

          {/* Negative */}

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-sm text-gray-500">
              Negative
            </p>

            <h3 className="mt-2 text-3xl font-bold text-red-600">
              {negative}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {negativePercentage}% of analyzed feedback
            </p>
          </div>

          {/* Neutral */}

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-sm text-gray-500">
              Neutral
            </p>

            <h3 className="mt-2 text-3xl font-bold text-yellow-600">
              {neutral}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {neutralPercentage}% of analyzed feedback
            </p>
          </div>
        </div>

        {/* =========================
            CHART 1 - SENTIMENT
        ========================= */}

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h3 className="text-xl font-bold text-gray-900">
            Sentiment Breakdown
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Distribution of customer feedback by sentiment
          </p>

          <div className="mt-6 h-80 w-full">
            {loading ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                Loading chart...
              </div>
            ) : analyzedFeedback === 0 ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                No sentiment data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sentimentData}>
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="name" />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Bar
                    dataKey="count"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* =========================
            CHART 2 - VOLUME
        ========================= */}

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h3 className="text-xl font-bold text-gray-900">
            Feedback Volume Over Time
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Number of customer feedback entries received over time
          </p>

          <div className="mt-6 h-80 w-full">
            {loading ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                Loading chart...
              </div>
            ) : volumeData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                No feedback volume data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeData}>
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="date" />

                  <YAxis allowDecimals={false} />

                  <Tooltip />

                  <Bar
                    dataKey="count"
                    fill="#16a34a"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* =========================
            CHART 3 - TOP THEMES
        ========================= */}

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h3 className="text-xl font-bold text-gray-900">
            Top Customer Feedback Themes
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Most frequently identified themes in customer feedback
          </p>

          <div className="mt-6 h-80 w-full">
            {loading ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                Loading chart...
              </div>
            ) : themeData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                No theme data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={themeData}
                  layout="vertical"
                  margin={{
                    left: 30,
                    right: 20,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    type="number"
                    allowDecimals={false}
                  />

                  <YAxis
                    type="category"
                    dataKey="name"
                    width={100}
                  />

                  <Tooltip />

                  <Bar
                    dataKey="count"
                    fill="#9333ea"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* =========================
            SENTIMENT PIE CHART
        ========================= */}

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h3 className="text-xl font-bold text-gray-900">
            Sentiment Distribution
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Overall proportion of positive, negative and neutral feedback
          </p>

          <div className="mt-6 h-80 w-full">
            {loading ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                Loading chart...
              </div>
            ) : analyzedFeedback === 0 ? (
              <div className="flex h-full items-center justify-center text-gray-500">
                No sentiment data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sentimentData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={110}
                    label
                  >
                    {sentimentData.map((item, index) => (
                      <Cell
                        key={`cell-${item.name}-${index}`}
                      />
                    ))}
                  </Pie>

                  <Tooltip />

                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* =========================
            RECENT FEEDBACK
        ========================= */}

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h3 className="text-xl font-bold text-gray-900">
            Recent Customer Feedback
          </h3>

          {loading ? (
            <p className="mt-4 text-gray-500">
              Loading feedback...
            </p>
          ) : feedbacks.length === 0 ? (
            <p className="mt-4 text-gray-500">
              No feedback available yet.
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {feedbacks.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-gray-900">
                        {item.customerName}
                      </p>

                      <p className="mt-1 text-gray-600">
                        {item.feedback}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {item.theme && (
                          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
                            {item.theme}
                          </span>
                        )}

                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                          {item.status}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-gray-400">
                        {new Date(
                          item.createdAt
                        ).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-sm font-semibold ${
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}