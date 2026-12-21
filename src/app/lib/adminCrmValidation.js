const CLIENT_FIELDS = ["name", "company", "email", "phone", "region", "status", "notes"];
const PROJECT_FIELDS = ["title", "serviceType", "status", "startDate", "dueDate", "value", "description"];
const CLIENT_STATUS = ["active", "inactive", "vip"];
const PROJECT_STATUS = ["pending", "ongoing", "delivered", "cancelled"];

export function isValidAdminObjectId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeText(value, max, optional = true) {
  if (typeof value !== "string") return null;
  const result = value.trim();
  if (result.length > max || (!optional && !result)) return null;
  return result;
}

function normalizeEmail(value) {
  const email = normalizeText(value, 320);
  if (email === null || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null;
  return email;
}

export function validateClientInput(body, { create = false } = {}) {
  if (!isObject(body)) return { error: "Invalid client data." };
  const allowed = Object.fromEntries(CLIENT_FIELDS.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]));
  if (create && !Object.hasOwn(allowed, "name")) return { error: "Name is required." };

  const limits = { name: 300, company: 500, phone: 80, region: 200, notes: 20000 };
  for (const [field, max] of Object.entries(limits)) {
    if (!Object.hasOwn(allowed, field)) continue;
    const normalized = normalizeText(allowed[field], max, field !== "name");
    if (normalized === null) return { error: "Invalid client data." };
    allowed[field] = normalized;
  }
  if (Object.hasOwn(allowed, "email")) {
    const email = normalizeEmail(allowed.email);
    if (email === null) return { error: "Invalid client email." };
    allowed.email = email;
  }
  if (allowed.status !== undefined && !CLIENT_STATUS.includes(allowed.status)) return { error: "Invalid client status." };
  if (create && allowed.status === undefined) allowed.status = "active";
  if (create) {
    for (const field of ["company", "email", "phone", "region", "notes"]) if (allowed[field] === undefined) allowed[field] = "";
  }
  return { value: allowed };
}

function parseDate(value) {
  if (value === "" || value === null) return { ok: true, value: null };
  if (typeof value !== "string" && !(value instanceof Date)) return { ok: false };
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? { ok: false } : { ok: true, value: date };
}

export function validateProjectInput(body, { create = false } = {}) {
  if (!isObject(body)) return { error: "Invalid project data." };
  const allowed = Object.fromEntries(PROJECT_FIELDS.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]));
  if (create && !Object.hasOwn(allowed, "title")) return { error: "Title is required." };
  for (const [field, max] of [["title", 1000], ["serviceType", 300], ["description", 20000]]) {
    if (!Object.hasOwn(allowed, field)) continue;
    const normalized = normalizeText(allowed[field], max, field !== "title");
    if (normalized === null) return { error: "Invalid project data." };
    allowed[field] = normalized;
  }
  if (allowed.status !== undefined && !PROJECT_STATUS.includes(allowed.status)) return { error: "Invalid project status." };
  if (create && allowed.status === undefined) allowed.status = "pending";
  if (Object.hasOwn(allowed, "value")) {
    const raw = allowed.value;
    if (raw === "" || raw === null) allowed.value = create ? 0 : null;
    else if ((typeof raw !== "number" && !(typeof raw === "string" && raw.trim())) || !Number.isFinite(Number(raw)) || Number(raw) < 0 || Number(raw) > 1_000_000_000) return { error: "Project value must be a valid non-negative number." };
    else allowed.value = Number(raw);
  }
  for (const field of ["startDate", "dueDate"]) {
    if (!Object.hasOwn(allowed, field)) continue;
    const parsed = parseDate(allowed[field]);
    if (!parsed.ok) return { error: "Project dates must be valid dates." };
    allowed[field] = parsed.value;
  }
  if (create) {
    for (const field of ["serviceType", "description"]) if (allowed[field] === undefined) allowed[field] = "";
    if (allowed.value === undefined) allowed.value = 0;
    for (const field of ["startDate", "dueDate"]) if (allowed[field] === undefined) allowed[field] = null;
  }
  return { value: allowed };
}
