export function escapeSearchRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function clientSearchTerm(value) {
  return typeof value === "string" ? value.trim().slice(0, 200) : "";
}
