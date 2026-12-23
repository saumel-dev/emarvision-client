export function adminUiError(status, payload, fallback) {
  if ((status === 400 || status === 409) && typeof payload?.error === "string" && payload.error.trim()) {
    return payload.error;
  }
  return fallback;
}

export function adminUiException(status, payload, fallback) {
  const error = new Error(adminUiError(status, payload, fallback));
  error.safeForAdmin = (status === 400 || status === 409) && typeof payload?.error === "string";
  return error;
}

export function adminLoginError(status) {
  if (status === 429) return "Please wait a little while before trying again.";
  return "Invalid email or password.";
}
