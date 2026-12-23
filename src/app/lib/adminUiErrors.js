export function adminUiError(status, payload, fallback) {
  if (status === 401) return "আবার login করুন।";
  if (status === 403) return "অনুমতি নেই।";
  if (status === 413) return "ফাইল বেশি বড়।";
  if ((status === 400 || status === 409) && typeof payload?.error === "string" && payload.error.trim()) {
    return payload.error;
  }
  return fallback;
}

export function adminUiException(status, payload, fallback) {
  const error = new Error(adminUiError(status, payload, fallback));
  error.safeForAdmin = [400, 401, 403, 409, 413].includes(status)
    && (status !== 400 && status !== 409 || typeof payload?.error === "string");
  return error;
}

export function adminLoginError(status) {
  if (status === 429) return "Please wait a little while before trying again.";
  return "Invalid email or password.";
}

export function storeAdminFlash(message) {
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem("admin-ui-flash", message);
    } catch {
      // The form's own state remains available if browser storage is blocked.
    }
  }
}

export function confirmAdminRemoval(event) {
  const button = event.target.closest?.("button");
  const label = button?.getAttribute("aria-label") || button?.textContent || "";
  if (!/\b(remove|delete)\b/i.test(label)) return;
  if (!window.confirm(`Remove this item? This cannot be undone.`)) {
    event.preventDefault();
    event.stopPropagation();
  }
}
