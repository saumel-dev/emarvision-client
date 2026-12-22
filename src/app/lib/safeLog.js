const MAX_MESSAGE_LENGTH = 120;

function safeText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[redacted]")
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "[redacted]")
    .replace(/\+?\d[\d\s().-]{6,}\d/g, "[redacted]")
    .replace(/\b(email|phone|name|address|password|secret|token|uri|url)\b\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
    .replace(/["'`][^"'`\n]{1,80}["'`]/g, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MESSAGE_LENGTH);
}

function safeIdentifier(value) {
  return typeof value === "string" && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(value) ? value : "";
}

export function safeErrorDetails(error) {
  const details = {};
  const name = safeIdentifier(error?.name);
  const code = safeIdentifier(error?.code);
  const message = safeText(error?.message);
  if (name) details.name = name;
  if (code) details.code = code;
  if (message) details.message = message;
  return details;
}

export function safeLog(logger, label, error) {
  logger(label, safeErrorDetails(error));
}
