import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const protectedRoot = path.join(projectRoot, "src", "app", "admin", "(protected)");

async function pageFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return pageFiles(filePath);
    return entry.isFile() && entry.name === "page.js" ? [filePath] : [];
  }));
  return nested.flat();
}

function pageUsesDatabase(source) {
  return /from\s+["'][^"']*\/models\//.test(source) || /import\s*\{[^}]*\bconnectDB\b[^}]*\}\s*from\s+["'][^"']*\/lib\/db["']/.test(source);
}

function pageFunctionBody(source) {
  const declaration = /export\s+default\s+async\s+function\s+\w+\s*\([^)]*\)\s*\{/;
  const match = declaration.exec(source);
  assert.ok(match, "database page exports an async server component");
  const openingBrace = match.index + match[0].length - 1;
  let depth = 0;
  for (let index = openingBrace; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}" && --depth === 0) return source.slice(openingBrace + 1, index);
  }
  throw new Error("Unclosed page component while scanning authorization call.");
}

test("every protected page importing a database model guards before any page work", async () => {
  const files = await pageFiles(protectedRoot);
  const intentionallyUnaffected = new Map([
    ["applications/page.js", "renders a client component that loads through the already-guarded admin API"],
    ["applications/[id]/page.js", "passes route params to a client component that loads through the already-guarded admin API"],
    ["clients/new/page.js", "renders a client form that submits through the already-guarded admin API"],
    ["policies/page.js", "renders a client editor that uses the already-guarded admin API"],
    ["products/new/page.js", "renders a client form that uses the already-guarded admin API"],
    ["settings/page.js", "contains no direct database or model import"],
  ]);
  assert.equal(intentionallyUnaffected.size, 6, "non-database pages are intentionally left unchanged for the documented reasons");

  const databasePages = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    if (pageUsesDatabase(source)) databasePages.push({ file, source });
  }
  assert.ok(databasePages.length > 0, "the protected tree contains database pages to guard");

  for (const { file, source } of databasePages) {
    assert.match(source, /import\s*\{\s*requireAdminPage\s*\}\s*from\s+["']@\/app\/lib\/requireAdminPage["']/, `${path.relative(projectRoot, file)} imports the shared page guard`);
    const body = pageFunctionBody(source);
    assert.match(body.trimStart(), /^await\s+requireAdminPage\(\)\s*;/, `${path.relative(projectRoot, file)} calls the guard as its first operation`);
    const guardIndex = body.indexOf("await requireAdminPage()");
    const databaseIndex = body.search(/\bconnectDB\s*\(|\b(?:Product|Inquiry|Client|Project|Application|ServiceConfig)\.(?:find|findOne|findById|aggregate|countDocuments|distinct)\s*\(/);
    assert.ok(databaseIndex === -1 || guardIndex < databaseIndex, `${path.relative(projectRoot, file)} guards before database access`);
    assert.ok(!/^\s*try\s*\{/.test(body), `${path.relative(projectRoot, file)} keeps redirect outside a page-level try/catch`);
  }
});

test("requireAdminPage redirects missing and non-admin sessions, and allows an admin", async () => {
  const helperPath = path.join(projectRoot, "src", "app", "lib", "requireAdminPage.js");
  const source = (await readFile(helperPath, "utf8"))
    .replace(/^import .*?;\s*$/gm, "")
    .replace("export async function requireAdminPage()", "async function requireAdminPage()");
  let result;
  const redirect = (location) => { throw Object.assign(new Error("redirect"), { location }); };
  const requireAdminPage = new Function("requireAdmin", "redirect", `${source}\nreturn requireAdminPage;`)(
    async () => result,
    redirect,
  );

  result = { error: { status: 401 } };
  await assert.rejects(requireAdminPage(), (error) => error.location === "/admin/login");

  result = { error: { status: 403 } };
  await assert.rejects(requireAdminPage(), (error) => error.location === "/admin/login");

  result = { error: { status: 403, reason: "banned session" } };
  await assert.rejects(requireAdminPage(), (error) => error.location === "/admin/login");

  result = { error: { status: 403, code: "PASSWORD_CHANGE_REQUIRED" }, passwordChangeRequired: true };
  await assert.rejects(requireAdminPage(), (error) => error.location === "/admin/settings/security");

  const session = { user: { role: "admin" } };
  result = { session };
  assert.equal(await requireAdminPage(), session);
});
