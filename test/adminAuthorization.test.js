import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiRoot = path.join(projectRoot, "src", "app", "api");
const adminRoot = path.join(apiRoot, "admin");
const supportedMethods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

async function routeFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return routeFiles(fullPath);
    return entry.isFile() && entry.name === "route.js" ? [fullPath] : [];
  }));
  return nested.flat();
}

function extractBlock(source, openingBrace) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let index = openingBrace; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") { blockComment = false; index += 1; }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "/" && next === "/") { lineComment = true; index += 1; continue; }
    if (char === "/" && next === "*") { blockComment = true; index += 1; continue; }
    if (char === "\"" || char === "'" || char === "`") { quote = char; continue; }
    if (char === "{") depth += 1;
    if (char === "}" && --depth === 0) return source.slice(openingBrace + 1, index);
  }
  throw new Error("Unclosed JavaScript block while scanning route handlers.");
}

function exportedHandlers(source) {
  const handlers = [];
  const declaration = /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\s*\([^)]*\)\s*\{/g;
  let match;
  while ((match = declaration.exec(source))) {
    handlers.push({ method: match[1], body: extractBlock(source, match.index + match[0].length - 1) });
  }
  return handlers;
}

function firstStatementBody(body) {
  const trimmed = body.trimStart();
  if (!trimmed.startsWith("try")) return trimmed;
  const tryStart = trimmed.indexOf("{");
  if (tryStart < 0 || !/^try\s*\{/.test(trimmed)) return trimmed;
  return extractBlock(trimmed, tryStart).trimStart();
}

test("every admin route handler starts with requireAdmin and immediately returns a denial", async () => {
  const files = await routeFiles(adminRoot);
  const exceptions = new Map([
    [path.join(adminRoot, "setup", "route.js"), "own NODE_ENV, setup secret and rate-limit guards"],
    [path.join(adminRoot, "reset-admin", "route.js"), "own NODE_ENV, setup secret and rate-limit guards"],
    [path.join(adminRoot, "seed", "route.js"), "own NODE_ENV guard must run before requireAdmin"],
  ]);
  assert.deepEqual([...exceptions.values()], [
    "own NODE_ENV, setup secret and rate-limit guards",
    "own NODE_ENV, setup secret and rate-limit guards",
    "own NODE_ENV guard must run before requireAdmin",
  ], "setup, reset-admin and seed are intentionally exempt for the documented reasons");

  for (const file of files) {
    const source = await readFile(file, "utf8");
    const handlers = exportedHandlers(source).filter(({ method }) => supportedMethods.has(method));
    assert.ok(handlers.length > 0, `${path.relative(projectRoot, file)} exports a supported HTTP method`);
    if (file === path.join(adminRoot, "setup", "route.js") || file === path.join(adminRoot, "reset-admin", "route.js")) {
      for (const { method, body } of handlers) {
        assert.match(body.trimStart(), /^if\s*\(process\.env\.NODE_ENV\s*===\s*["']production["']\)\s*return\b/, `${path.relative(projectRoot, file)} ${method} starts with its own production guard`);
        assert.match(body, /process\.env\.ADMIN_SETUP_SECRET/, `${path.relative(projectRoot, file)} ${method} checks its own setup secret`);
      }
      continue;
    }
    if (file === path.join(adminRoot, "seed", "route.js")) {
      for (const { method, body } of handlers) {
        const orderedGuards = /if\s*\(process\.env\.NODE_ENV\s*===\s*["']production["']\)\s*return[\s\S]*?const\s*\{\s*error\s*\}\s*=\s*await\s+requireAdmin\(\);\s*if\s*\(error\)\s*return\s+error\s*;/.test(body);
        assert.ok(orderedGuards, `${path.relative(projectRoot, file)} ${method}: NODE_ENV guard first, then requireAdmin and immediate denial return`);
      }
      continue;
    }

    for (const { method, body } of handlers) {
      const first = firstStatementBody(body);
      const guard = file === path.join(adminRoot, "users", "route.js") && ["POST", "PATCH", "DELETE"].includes(method) ? "requireOwner" : "requireAdmin";
      assert.match(first, new RegExp(`^const\\s*\\{\\s*error(?:\\s*,[^}]*)?\\s*\\}\\s*=\\s*await\\s+${guard}\\(\\);\\s*if\\s*\\(error\\)\\s*return\\s+error\\s*;`), `${path.relative(projectRoot, file)} ${method} must call ${guard} first and immediately return its error`);
    }
  }
});

test("requireAdmin returns 401 without a session, 403 for a non-admin, and the admin session on success", async () => {
  const file = path.join(projectRoot, "src", "app", "lib", "requireAdmin.js");
  const source = (await readFile(file, "utf8"))
    .replace(/^import .*?;\s*$/gm, "")
    .replace("export async function requireAdmin()", "async function requireAdmin()");
  let session = null;
  let databaseConnections = 0;
  const requireAdmin = new Function("headers", "auth", "authDB", "connectAuthDB", "NextResponse", "findStoredUser", `${source}\nreturn requireAdmin;`)(
    async () => new Headers(),
    { api: { getSession: async () => session } },
    { collection: () => ({ findOne: async () => session?.storedUser || null }) },
    async () => { databaseConnections += 1; },
    { json: (payload, options) => Response.json(payload, options) },
    async (_collection, userId) => session?.storedUser && userId === session.user.id ? session.storedUser : null,
  );

  const unauthenticated = await requireAdmin();
  assert.equal(unauthenticated.error.status, 401);
  assert.equal(databaseConnections, 1);

  session = { user: { role: "user" } };
  const forbidden = await requireAdmin();
  assert.equal(forbidden.error.status, 403);

  session = { user: { role: "admin", banned: true } };
  const banned = await requireAdmin();
  assert.equal(banned.error.status, 403);

  session = { user: { role: "admin", email: "admin@example.test" } };
  const allowed = await requireAdmin();
  assert.equal(allowed.error, undefined);
  assert.equal(allowed.session, session);

  session = {
    user: { id: "0000000000000000000000aa", role: "admin" },
    storedUser: { role: "admin", isOwner: false, mustChangePassword: true },
  };
  const required = await requireAdmin();
  assert.equal(required.error.status, 403);
  assert.equal(required.passwordChangeRequired, true);

  session.storedUser.mustChangePassword = false;
  assert.equal((await requireAdmin()).error, undefined);
});
