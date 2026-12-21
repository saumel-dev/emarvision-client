export function cleanSection(section, input) {
  if (section !== "applicationForm" || typeof input?.enabled !== "boolean" || !Array.isArray(input.fields)) throw new Error("Invalid section");
  return { enabled: input.enabled, fields: input.fields };
}
