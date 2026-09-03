"use client";

import { useEffect, useState } from "react";

type Member = {
  id: number;
  name: string;
  email: string;
  role: string;
  workspaceId: number;
  createdAt: string;
};

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("VIEWER");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [adding, setAdding] = useState(false);

  async function loadMembers() {
    try {
      setLoading(true);

      const response = await fetch("/api/members");

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load members");
      }

      setMembers(data.members);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load members"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  async function addMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");
    setAdding(true);

    try {
      const response = await fetch("/api/members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to add member");
      }

      setMessage("Member added successfully.");

      setName("");
      setEmail("");
      setPassword("");
      setRole("VIEWER");

      await loadMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add member"
      );
    } finally {
      setAdding(false);
    }
  }

  async function changeRole(id: number, newRole: string) {
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/members", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          role: newRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update role");
      }

      setMessage("Member role updated successfully.");

      await loadMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update role"
      );
    }
  }

  async function removeMember(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this member?"
    );

    if (!confirmed) {
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/members", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to remove member");
      }

      setMessage("Member removed successfully.");

      await loadMembers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove member"
      );
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Workspace Members
          </h1>

          <p className="mt-2 text-gray-600">
            Manage users and their roles in your LOOP workspace.
          </p>
        </div>

        {/* Messages */}
        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* Add Member */}
        <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold text-gray-900">
            Add New Member
          </h2>

          <form
            onSubmit={addMember}
            className="grid gap-4 md:grid-cols-2"
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter member name"
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                minLength={6}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Role
              </label>

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500"
              >
                <option value="VIEWER">Viewer</option>
                <option value="ANALYST">Analyst</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={adding}
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {adding ? "Adding Member..." : "Add Member"}
              </button>
            </div>
          </form>
        </section>

        {/* Members Table */}
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Team Members
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {members.length} member
                {members.length !== 1 ? "s" : ""}
              </p>
            </div>

            <button
              onClick={loadMembers}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="py-10 text-center text-gray-500">
              Loading members...
            </div>
          ) : members.length === 0 ? (
            <div className="rounded-lg bg-gray-50 py-10 text-center text-gray-500">
              No members found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 text-left">
                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                      Name
                    </th>

                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                      Email
                    </th>

                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                      Role
                    </th>

                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                      Joined
                    </th>

                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {members.map((member) => (
                    <tr
                      key={member.id}
                      className="border-b border-gray-100 last:border-0"
                    >
                      <td className="px-4 py-4 font-medium text-gray-900">
                        {member.name}
                      </td>

                      <td className="px-4 py-4 text-gray-600">
                        {member.email}
                      </td>

                      <td className="px-4 py-4">
                        <select
                          value={member.role}
                          onChange={(e) =>
                            changeRole(member.id, e.target.value)
                          }
                          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                        >
                          <option value="ADMIN">Admin</option>
                          <option value="ANALYST">Analyst</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                      </td>

                      <td className="px-4 py-4 text-sm text-gray-500">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-4">
                        {member.id === members[0]?.id ? (
                          <span className="text-sm text-gray-400">
                            Workspace Owner
                          </span>
                        ) : (
                          <button
                            onClick={() => removeMember(member.id)}
                            className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}