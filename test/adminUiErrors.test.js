import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { adminLoginError, adminUiError, adminUiException, confirmAdminRemoval } from "../src/app/lib/adminUiErrors.js";

test("admin UI only preserves validation and conflict messages", () => {
  assert.equal(adminUiError(400, { error: "Name is required." }, "Try again."), "Name is required.");
  assert.equal(adminUiError(409, { error: "This item already exists." }, "Try again."), "This item already exists.");
  assert.equal(adminUiError(401, { error: "secret details" }, "Try again."), "আবার login করুন।");
  assert.equal(adminUiError(404, { error: "stack information" }, "Try again."), "Try again.");
  assert.equal(adminUiError(500, { error: "database internals" }, "Try again."), "Try again.");
  assert.equal(adminUiError(401, { error: "private" }, "Try again."), "আবার login করুন।");
  assert.equal(adminUiError(403, { error: "private" }, "Try again."), "অনুমতি নেই।");
  assert.equal(adminUiError(413, { error: "private" }, "Try again."), "ফাইল বেশি বড়।");
  assert.equal(adminUiError(400, { error: { message: "not a string" } }, "Try again."), "Try again.");
  assert.equal(adminUiException(400, { error: "Invalid field." }, "Try again.").safeForAdmin, true);
  assert.equal(adminUiException(500, { error: "secret" }, "Try again.").safeForAdmin, false);
  assert.equal(adminUiException(413, { error: "private" }, "Try again.").message, "ফাইল বেশি বড়।");
  assert.equal(adminUiException(413, { error: "private" }, "Try again.").safeForAdmin, true);
});

test("save redirects preserve a one-time admin success message", async () => {
  const shell = await readFile(new URL("../src/Components/admin/AdminShell.jsx", import.meta.url), "utf8");
  const productForm = await readFile(new URL("../src/app/admin/(protected)/products/ProductForm.jsx", import.meta.url), "utf8");
  const clientForm = await readFile(new URL("../src/app/admin/(protected)/clients/ClientForm.jsx", import.meta.url), "utf8");
  assert.match(shell, /admin-ui-flash/);
  assert.match(productForm, /storeAdminFlash\(/);
  assert.match(clientForm, /storeAdminFlash\(/);
});

test("status controls disable while saving and restore the previous value on failure", async () => {
  for (const file of [
    "../src/app/admin/(protected)/inquiries/InquiryStatusPicker.jsx",
    "../src/app/admin/(protected)/clients/[id]/ProjectStatusPicker.jsx",
    "../src/app/admin/(protected)/products/VisibilityToggle.jsx",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /disabled=\{(?:loading)/);
    assert.match(source, /setValue\(previous\)|setState\(!next\)/);
  }
});

test("application, policy and category actions expose progress and completion feedback", async () => {
  const application = await readFile(new URL("../src/Components/admin/ApplicationDetails.jsx", import.meta.url), "utf8");
  const policy = await readFile(new URL("../src/app/admin/(protected)/policies/PolicyEditor.jsx", import.meta.url), "utf8");
  const productForm = await readFile(new URL("../src/app/admin/(protected)/products/ProductForm.jsx", import.meta.url), "utf8");
  assert.match(application, /Updating application/);
  assert.match(application, /Application updated successfully/);
  assert.match(policy, /disabled=\{saving\}/);
  assert.match(policy, /Saved/);
  assert.match(productForm, /Category added successfully/);
  assert.match(productForm, /disabled=\{!newCategory\.trim\(\) \|\| addingCategory\}/);
});

test("cancelled admin removal prevents the destructive click handler", () => {
  const previousWindow = globalThis.window;
  let prevented = false;
  let stopped = false;
  globalThis.window = { confirm: () => false };
  try {
    confirmAdminRemoval({
      target: { closest: () => ({ getAttribute: () => "Remove section", textContent: "" }) },
      preventDefault: () => { prevented = true; },
      stopPropagation: () => { stopped = true; },
    });
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
  assert.equal(prevented, true);
  assert.equal(stopped, true);
});

test("protected admin errors are generic and expose a retry action", async () => {
  for (const file of [
    "../src/app/admin/error.js",
    "../src/app/admin/(protected)/error.js",
    "../src/app/admin/(protected)/services/error.js",
    "../src/app/admin/(protected)/services/[productId]/error.js",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /onClick=\{retry\}/);
    assert.doesNotMatch(source, /error\.(?:message|stack)/);
  }
});

test("policy and service editor removal actions are guarded by confirmation", async () => {
  const policy = await readFile(new URL("../src/app/admin/(protected)/policies/PolicyEditor.jsx", import.meta.url), "utf8");
  const services = await readFile(new URL("../src/app/admin/(protected)/services/[productId]/ServiceConfigEditor.jsx", import.meta.url), "utf8");
  assert.match(policy, /onClickCapture=\{confirmAdminRemoval\}/);
  assert.match(services, /onClickCapture=\{confirmAdminRemoval\}/);
  assert.match(policy, /maxLength=\{2000\}/);
  assert.match(policy, /maxLength=\{1000\}/);
  assert.match(policy, /maxLength=\{12000\}/);
  assert.match(policy, /No policies are configured yet/);
});

test("destructive admin controls use the shared dialog instead of native popups", async () => {
  for (const file of [
    "../src/app/admin/(protected)/clients/ClientActions.jsx",
    "../src/app/admin/(protected)/clients/[id]/ProjectDeleteButton.jsx",
    "../src/app/admin/(protected)/inquiries/[id]/InquiryDeleteButton.jsx",
    "../src/app/admin/(protected)/products/ProductActions.jsx",
    "../src/app/admin/(protected)/products/OfferButton.jsx",
    "../src/app/admin/(protected)/products/BulkCoverUpload.jsx",
    "../src/app/admin/(protected)/SeedButton.jsx",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /ConfirmDialog/);
    assert.doesNotMatch(source, /(?:window\.)?confirm\s*\(/);
    assert.doesNotMatch(source, /(?:window\.)?alert\s*\(/);
  }
});

test("client-side protected data loads offer a retry path", async () => {
  const applications = await readFile(new URL("../src/Components/admin/ApplicationsList.jsx", import.meta.url), "utf8");
  const applicationDetails = await readFile(new URL("../src/Components/admin/ApplicationDetails.jsx", import.meta.url), "utf8");
  const company = await readFile(new URL("../src/app/admin/(protected)/settings/CompanyForm.jsx", import.meta.url), "utf8");
  assert.match(applications, /Could not load applications/);
  assert.match(applications, /setReloadToken/);
  assert.match(applicationDetails, /onClick=\{\(\)=>\{setError\(""\);load\(\);\}\}/);
  assert.match(company, /onClick=\{load\}/);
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
