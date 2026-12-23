"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, ShieldOff } from "lucide-react";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load admin users.");
      setUsers(result);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  async function toggleUser(user) {
    const action = user.disabled ? "activate" : "deactivate";
    const verb = user.disabled ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${verb} ${user.name || user.email}?`)) return;
    setBusyId(user.id);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update admin user.");
      setMessage(`${user.name || user.email} was ${user.disabled ? "activated" : "deactivated"}.`);
      await loadUsers();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-normal text-white">Admin users</h1>
          <p className="mt-1 text-sm text-white/50">View admin accounts and control access.</p>
        </div>
        <button type="button" onClick={loadUsers} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-50">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {(message || error) && <p role="status" className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-500/20 bg-red-500/10 text-red-300" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"}`}>{error || message}</p>}
      {loading ? <p className="text-sm text-white/50">Loading admin users…</p> : users.length === 0 ? <p className="rounded-2xl border border-white/10 bg-[#1D1929] p-8 text-center text-white/50">No admin users found.</p> : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1D1929]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/40"><th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-white/5">{users.map((user) => (
                <tr key={user.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4 text-white">{user.name || "—"}</td>
                  <td className="px-5 py-4 text-white/60">{user.email}</td>
                  <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${user.disabled ? "border-red-500/20 bg-red-500/10 text-red-300" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"}`}><span className="size-1.5 rounded-full bg-current" />{user.disabled ? "Disabled" : "Active"}</span></td>
                  <td className="px-5 py-4 text-right"><button type="button" onClick={() => toggleUser(user)} disabled={busyId === user.id} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/80 hover:bg-white/5 disabled:opacity-50">{user.disabled ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}{busyId === user.id ? "Saving…" : user.disabled ? "Activate" : "Deactivate"}</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
