"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, ShieldOff, Trash2 } from "lucide-react";
import ConfirmDialog from "@/Components/admin/ConfirmDialog";

function userActionError(code, fallback) {
  if (code === "ADMIN_NOT_FOUND") return "That admin account could not be found. Refresh the list and try again.";
  return code || fallback;
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load admin users.");
      setUsers(result.users ?? []);
      setIsOwner(result.isOwner === true);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  async function createAdmin(event) {
    event.preventDefault(); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create admin user.");
      setForm({ name: "", email: "", password: "" }); setMessage("Admin account created."); await loadUsers();
    } catch (e) { setError(e.message); }
  }

  useEffect(() => {
    const timer = setTimeout(loadUsers, 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  async function toggleUser(user) {
    const action = user.disabled ? "activate" : "deactivate";
    const verb = user.disabled ? "activate" : "deactivate";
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
      if (!response.ok) throw new Error(userActionError(result.error, "Could not update admin user."));
      setMessage(`${user.name || user.email} was ${user.disabled ? "activated" : "deactivated"}.`);
      await loadUsers();
    } catch (actionError) {
      setError(userActionError(actionError.message, "Could not update admin user."));
    } finally {
      setBusyId("");
    }
  }

  async function removeUser(user) {
    setBusyId(user.id); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(userActionError(result.error, "Could not remove admin user."));
      setMessage(`${user.name || user.email} was removed.`); await loadUsers();
    } catch (actionError) { setError(userActionError(actionError.message, "Could not remove admin user.")); }
    finally { setBusyId(""); }
  }

  return (
    <div className="p-6 lg:p-8">
      <ConfirmDialog open={Boolean(confirmation)} title={`${confirmation?.action} ${confirmation?.user.name || confirmation?.user.email}?`} message={confirmation?.action === "Remove" ? `Remove ${confirmation?.user.name || confirmation?.user.email}? This permanently deletes the account and login information.` : `Are you sure you want to ${confirmation?.action.toLowerCase()} ${confirmation?.user.name || confirmation?.user.email}?`} actionLabel={confirmation?.action} destructive={confirmation?.action !== "Activate"} pending={confirmPending} onCancel={() => setConfirmation(null)} onConfirm={async () => { if (!confirmation || confirmPending) return; setConfirmPending(true); try { if (confirmation.action === "Remove") await removeUser(confirmation.user); else await toggleUser(confirmation.user); setConfirmation(null); } finally { setConfirmPending(false); } }} />
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-normal text-white">Admin users</h1>
          <p className="mt-1 text-sm text-white/50">View admin accounts and control access.</p>
        </div>
        <button type="button" onClick={loadUsers} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-50">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {(message || error) && <p role="status" className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}>{error || message}</p>}
      {isOwner && <form onSubmit={createAdmin} className="mb-6 grid w-full max-w-xl gap-3 rounded-2xl border border-white/10 bg-[#1D1929] p-5"><h2 className="text-sm font-medium text-white">Create admin account</h2>{["name", "email", "password"].map((field) => <label key={field} className="text-xs text-white/60">{field === "password" ? "Temporary password (8+ characters)" : field[0].toUpperCase() + field.slice(1)}<input required minLength={field === "password" ? 8 : undefined} type={field === "password" ? "password" : field === "email" ? "email" : "text"} value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white" /></label>)}<button className="w-full rounded-lg bg-brand px-4 py-2 text-sm text-white">Create admin</button></form>}
      {loading ? <p className="text-sm text-white/50">Loading admin users…</p> : users.length === 0 ? <p className="rounded-2xl border border-white/10 bg-[#1D1929] p-8 text-center text-white/50">No admin users found.</p> : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1D1929]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/40"><th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-white/5">{users.map((user) => (
                <tr key={user.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4 text-white">{user.name || "—"}</td>
                  <td className="px-5 py-4 text-white/60">{user.email}</td>
                  <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${user.disabled ? "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-300" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}><span className="size-1.5 rounded-full bg-current" />{user.disabled ? "Disabled" : "Active"}</span></td>
                  <td className="px-5 py-4 text-right">{user.isOwner ? <span>Owner</span> : isOwner && <span className="inline-flex gap-2"><button type="button" onClick={() => setConfirmation({ action: user.disabled ? "Activate" : "Deactivate", user })} disabled={busyId === user.id} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/80">{user.disabled ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}{user.disabled ? "Activate" : "Deactivate"}</button><button type="button" aria-label={`Remove ${user.name || user.email}`} onClick={() => setConfirmation({ action: "Remove", user })} disabled={busyId === user.id} className="rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-300"><Trash2 size={14} /></button></span>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
