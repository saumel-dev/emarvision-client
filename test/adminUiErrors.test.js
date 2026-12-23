import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { adminLoginError, adminUiError, adminUiException } from "../src/app/lib/adminUiErrors.js";

test("admin UI only preserves validation and conflict messages", () => {
  assert.equal(adminUiError(400, { error: "Name is required." }, "Try again."), "Name is required.");
  assert.equal(adminUiError(409, { error: "This item already exists." }, "Try again."), "This item already exists.");
  assert.equal(adminUiError(401, { error: "secret details" }, "Try again."), "Try again.");
  assert.equal(adminUiError(404, { error: "stack information" }, "Try again."), "Try again.");
  assert.equal(adminUiError(500, { error: "database internals" }, "Try again."), "Try again.");
  assert.equal(adminUiError(400, { error: { message: "not a string" } }, "Try again."), "Try again.");
  assert.equal(adminUiException(400, { error: "Invalid field." }, "Try again.").safeForAdmin, true);
  assert.equal(adminUiException(500, { error: "secret" }, "Try again.").safeForAdmin, false);
});

test("admin login uses one credentials message and a separate rate-limit message", () => {
  assert.equal(adminLoginError(401), adminLoginError(403));
  assert.equal(adminLoginError(429), "Please wait a little while before trying again.");
  assert.notEqual(adminLoginError(429), adminLoginError(401));
});

test("admin catch-all requires an admin session before rendering its 404", async () => {
  const page = await readFile(new URL("../src/app/admin/[...slug]/page.js", import.meta.url), "utf8");
  const notFound = await readFile(new URL("../src/app/admin/not-found.js", import.meta.url), "utf8");
  assert.match(page, /await requireAdminPage\(\)/);
  assert.match(page, /notFound\(\)/);
  assert.match(notFound, /Admin page not found/);
  assert.match(notFound, /href="\/admin"/);
});

test("admin error boundaries do not render framework error details", async () => {
  for (const file of [
    "../src/app/admin/(protected)/services/error.js",
    "../src/app/admin/(protected)/services/[productId]/error.js",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /error\.(?:message|stack)/);
    assert.match(source, /Please try again/);
  }
});
