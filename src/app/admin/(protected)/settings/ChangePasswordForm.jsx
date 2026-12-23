"use client";

import { useState } from "react";
import { authClient } from "@/app/lib/auth-client";
import { Eye, EyeOff } from "lucide-react";
import { adminUiError } from "@/app/lib/adminUiErrors";

const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 pr-11 text-sm text-white placeholder:text-white/30 focus:border-brand/60 focus:outline-none focus:ring-1 focus:ring-brand/40 transition-colors";

function PasswordField({ id, label, value, onChange, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-white/70 uppercase tracking-wide">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          required
          placeholder={placeholder}
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute inset-y-0 end-3 flex items-center text-white/30 hover:text-white/70"
          tabIndex={-1}
        >
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}

export default function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState("idle"); // idle | saving | success | error
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (next !== confirm) {
      setErrorMsg("New passwords do not match.");
      setStatus("error");
      return;
    }
    if (next.length < 8) {
      setErrorMsg("New password must be at least 8 characters.");
      setStatus("error");
      return;
    }
    setStatus("saving");
    setErrorMsg("");

    let res;
    try {
      res = await authClient.changePassword({
        currentPassword: current,
        newPassword: next,
        revokeOtherSessions: false,
      });
    } catch {
      setErrorMsg("Could not change password. Please try again.");
      setStatus("error");
      return;
    }

    if (res.error) {
      setErrorMsg(res.error.status === 400 || res.error.status === 409
        ? adminUiError(res.error.status, { error: res.error.message }, "Could not change password. Please try again.")
        : "Could not change password. Please try again.");
      setStatus("error");
    } else {
      setStatus("success");
      setCurrent("");
      setNext("");
      setConfirm("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PasswordField
        id="current"
        label="Current Password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        placeholder="Enter current password"
      />
      <PasswordField
        id="new"
        label="New Password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        placeholder="Min. 8 characters"
      />
      <PasswordField
        id="confirm"
        label="Confirm New Password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Repeat new password"
      />

      {status === "error" && (
        <p className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
          {errorMsg}
        </p>
      )}
      {status === "success" && (
        <p className="rounded-xl bg-green-500/10 border border-green-500/20 px-4 py-3 text-sm text-green-400">
          Password changed successfully.
        </p>
      )}

      <button
        type="submit"
        disabled={status === "saving"}
        className="h-11 w-full rounded-xl bg-brand text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {status === "saving" ? "Saving…" : "Change Password"}
      </button>
    </form>
  );
}
