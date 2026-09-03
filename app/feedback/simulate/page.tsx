"use client";

import { useState } from "react";

const channels = ["Email", "Chat", "Social Media"];

export default function SimulateFeedback() {
  const [loading, setLoading] = useState("");
  const [message, setMessage] = useState("");

  const simulateChannel = async (channel: string) => {
    setLoading(channel);
    setMessage("");

    try {
      const response = await fetch("/api/feedback/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ channel }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Simulation failed.");
        return;
      }

      setMessage(
        `${data.channel} simulation completed successfully. ${data.imported} feedback items were added.`
      );
    } catch (error) {
      console.error("SIMULATION ERROR:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading("");
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Simulated Feedback Channels
        </h1>

        <p className="mt-2 text-gray-500">
          Simulate customer feedback coming from different communication
          channels.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {channels.map((channel) => (
            <div
              key={channel}
              className="rounded-xl bg-white p-6 text-center shadow"
            >
              <h2 className="text-xl font-bold text-gray-900">
                {channel}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Generate realistic {channel.toLowerCase()} feedback.
              </p>

              <button
                onClick={() => simulateChannel(channel)}
                disabled={loading !== ""}
                className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {loading === channel ? "Generating..." : `Simulate ${channel}`}
              </button>
            </div>
          ))}
        </div>

        {message && (
          <div className="mt-8 rounded-xl bg-white p-5 shadow">
            <p className="font-semibold text-gray-800">{message}</p>
          </div>
        )}
      </div>
    </main>
  );
}