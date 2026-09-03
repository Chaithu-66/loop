"use client";

export default function Feedback() {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;

    const customerName = (
      form.elements.namedItem("customerName") as HTMLInputElement
    ).value;

    const feedback = (
      form.elements.namedItem("feedback") as HTMLTextAreaElement
    ).value;

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName,
          feedback,
        }),
      });

      const data = await response.json();
      

      if (!response.ok) {
        alert(data.error);
        return;
      }

      alert(
  `Feedback submitted successfully!\nSentiment: ${data.feedback.sentiment}\nTheme: ${data.feedback.theme}`
);

      form.reset();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-3xl">

        <h1 className="text-3xl font-bold text-gray-900">
          Customer Feedback
        </h1>

        <p className="mt-2 text-gray-500">
          Add customer feedback for AI analysis.
        </p>

        <div className="mt-8 rounded-xl bg-white p-6 shadow">

          <form onSubmit={handleSubmit}>

            <label className="block text-sm font-medium text-gray-700">
              Customer Name
            </label>

            <input
              id="customerName"
              type="text"
              placeholder="Enter customer name"
              className="mt-2 w-full rounded-lg border p-3"
              required
            />

            <label className="mt-5 block text-sm font-medium text-gray-700">
              Feedback
            </label>

            <textarea
              id="feedback"
              placeholder="Enter customer feedback"
              rows={6}
              className="mt-2 w-full rounded-lg border p-3"
              required
            />

            <button
              type="submit"
              className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Submit Feedback
            </button>

          </form>

        </div>

      </div>
    </main>
  );
}