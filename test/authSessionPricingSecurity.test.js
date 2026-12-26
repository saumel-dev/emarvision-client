import test from "node:test";
import assert from "node:assert/strict";
import { GET as authGet, POST as authPost, DELETE as authDelete, OPTIONS as authOptions, PATCH as authPatch, PUT as authPut } from "../src/app/api/auth/[...all]/route.js";
import { POST as setupPost } from "../src/app/api/admin/setup/route.js";
import { POST as resetAdminPost } from "../src/app/api/admin/reset-admin/route.js";
import { POST as createApplication } from "../src/app/api/applications/route.js";
import { POST as quoteApplication } from "../src/app/api/applications/quote/route.js";

function request(url, data = {}, headers = {}) {
  return { url, headers: new Headers(headers), json: async () => data };
}
async function responseBody(response) { return response.json(); }
function resetMocks() {
  globalThis.__securityRateCalls = 0;
  globalThis.__securityAuthDbCalls = 0;
  globalThis.__securityAuthRequests = [];
  globalThis.__securityAuthBodies = [];
  globalThis.__securityUserUpdates = [];
  delete globalThis.__securityAuthSession;
  delete globalThis.__securityStoredUser;
  globalThis.__securityRateKeys = [];
  globalThis.__securityRateCounts = new Map();
  globalThis.__securityDbCalls = 0;
  globalThis.__securityProduct = { productId: "svc", titleEn: "Service" };
  globalThis.__securityConfig = {
    description: { status: "active" },
    applicationForm: { enabled: true, fields: [] },
    pricing: { enabled: true, mode: "fixed", basePrice: 100, currency: "SAR" },
    payment: { enabled: true, collection: "deposit", deposit: { type: "percentage", value: 25 }, methods: { bankTransfer: true } },
    tracking: { enabled: true, stages: [{ key: "received" }] },
  };
  delete globalThis.__securitySavedApplication;
}

test("auth sign-in has an 8-per-minute mock rate limit scoped only to email sign-in routes", async () => {
  resetMocks();
  const login = () => authPost(request("https://www.emarvision.com/api/auth/sign-in/email", {}, { "x-forwarded-for": "198.51.100.8, 10.0.0.2" }));
  for (let i = 0; i < 8; i += 1) assert.notEqual((await login()).status, 429);
  assert.equal((await login()).status, 429);
  assert.ok(globalThis.__securityRateKeys.every((key) => key === "login:198.51.100.8"));
  const before = globalThis.__securityRateCalls;
  assert.notEqual((await authPost(request("https://www.emarvision.com/api/auth/sign-out"))).status, 429);
  assert.equal(globalThis.__securityRateCalls, before);
});

test("all Better Auth admin HTTP endpoints are blocked before auth/database handling", async () => {
  resetMocks();
  const endpoints = ["ban-user", "unban-user", "set-role", "remove-user", "admin-update-user", "set-user-password", "impersonate-user", "list-users", "create-user"];
  for (const endpoint of endpoints) {
    for (const [method, call] of [["GET", authGet], ["POST", authPost], ["PUT", authPut], ["PATCH", authPatch], ["DELETE", authDelete], ["OPTIONS", authOptions]]) {
      const response = await call(request(`https://www.emarvision.com/api/auth/admin/${endpoint}`));
      assert.equal(response.status, 403, `${method} ${endpoint} is blocked`);
    }
  }
  for (const endpoint of ["set-user-password", "create-user", "set-role", "ban-user", "remove-user", "impersonate-user"]) {
    for (const pathname of [`/api/auth/admin/${endpoint}/`, `/api/auth/admin/${endpoint}`]) {
      for (const call of [authGet, authPost]) assert.equal((await call(request(`https://www.emarvision.com${pathname}`))).status, 403, `${pathname} is blocked`);
    }
  }
  for (const pathname of ["/api/auth/admin", "/api/auth/admin/", "/API/AUTH/ADMIN/ban-user", "/api/auth/admin%2fban-user", "/api/auth/%61dmin/list-users", "/api/auth/admin%252fban-user"]) {
    const response = await authPost(request(`https://www.emarvision.com${pathname}`));
    assert.equal(response.status, 403, `${pathname} is blocked`);
  }
  assert.equal(globalThis.__securityAuthRequests.length, 0);
  assert.equal(globalThis.__securityAuthDbCalls || 0, 0);
  assert.equal(globalThis.__securityRateCalls, 0);
});

test("client-supplied isOwner is not accepted by Better Auth user input", async () => {
  const source = await (await import("node:fs/promises")).readFile(new URL("../src/app/lib/auth.js", import.meta.url), "utf8");
  assert.match(source, /isOwner:\s*\{[^}]*input:\s*false/);
});

test("email login, logout, session, and password-change HTTP routes remain available", async () => {
  resetMocks();
  for (const pathname of ["/api/auth/sign-in/email", "/api/auth/sign-out"]) {
    assert.equal((await authPost(request(`https://www.emarvision.com${pathname}`))).status, 200);
  }
  assert.equal((await authPost(request("https://www.emarvision.com/api/auth/change-password", {
    currentPassword: "old-password", newPassword: "new-password",
  }))).status, 200);
  assert.equal((await authGet(request("https://www.emarvision.com/api/auth/get-session"))).status, 200);
  assert.deepEqual(globalThis.__securityAuthRequests, [
    "/api/auth/sign-in/email", "/api/auth/sign-out", "/api/auth/change-password", "/api/auth/get-session",
  ]);
});

test("flagged new admins cannot use other auth endpoints, but password change clears the server flag and logout stays open", async () => {
  resetMocks();
  const userId = "0000000000000000000000aa";
  globalThis.__securityAuthSession = { user: { id: userId, role: "admin" } };
  globalThis.__securityStoredUser = { _id: { toString: () => userId }, role: "admin", isOwner: false, mustChangePassword: true, banned: false };

  assert.equal((await authGet(request("https://www.emarvision.com/api/auth/get-session"))).status, 403);
  assert.equal((await authPost(request("https://www.emarvision.com/api/auth/sign-out"))).status, 200);

  const changed = await authPost(request("https://www.emarvision.com/api/auth/change-password", {
    currentPassword: "old-secret", newPassword: "new-secret",
  }));
  assert.equal(changed.status, 200);
  assert.equal(globalThis.__securityStoredUser.mustChangePassword, false);
  assert.equal(globalThis.__securityUserUpdates.length, 1);
  assert.equal(globalThis.__securityUserUpdates[0].filter._id.toHexString(), userId);

  globalThis.__securityStoredUser.mustChangePassword = true;
  globalThis.__securityStoredUser.isOwner = true;
  globalThis.__securityAuthSession = { user: { id: userId, role: "admin", isOwner: false } };
  assert.equal((await authGet(request("https://www.emarvision.com/api/auth/get-session"))).status, 200);

  globalThis.__securityStoredUser.isOwner = false;
  globalThis.__securityStoredUser.mustChangePassword = false;
  assert.equal((await authGet(request("https://www.emarvision.com/api/auth/get-session"))).status, 200);
});

test("password change rejects an unchanged password and always revokes other sessions server-side", async () => {
  resetMocks();
  const samePassword = await authPost(request("https://www.emarvision.com/api/auth/change-password", {
    currentPassword: "same-secret", newPassword: "same-secret", revokeOtherSessions: false,
  }));
  assert.equal(samePassword.status, 400);
  assert.equal(globalThis.__securityAuthRequests.length, 0);
  assert.equal(globalThis.__securityAuthDbCalls, 0);

  const changed = await authPost(request("https://www.emarvision.com/api/auth/change-password", {
    currentPassword: "old-secret", newPassword: "new-secret", revokeOtherSessions: false,
  }));
  assert.equal(changed.status, 200);
  assert.deepEqual(globalThis.__securityAuthBodies, [{
    currentPassword: "old-secret", newPassword: "new-secret", revokeOtherSessions: true,
  }]);
  for (const pathname of ["/api/auth/change%2Dpassword", "/api/auth//change-password/"]) {
    assert.equal((await authPost(request(`https://www.emarvision.com${pathname}`, {
      currentPassword: "old-secret", newPassword: "another-new-secret", revokeOtherSessions: false,
    }))).status, 200, `${pathname} still uses the guarded password-change path`);
  }
  assert.equal(globalThis.__securityAuthBodies.length, 3);
  assert.ok(globalThis.__securityAuthBodies.every((body) => body.revokeOtherSessions === true));
  assert.deepEqual(globalThis.__securityAuthRequests, [
    "/api/auth/change-password", "/api/auth/change-password", "/api/auth/change-password",
  ]);
  assert.equal(globalThis.__securityAuthDbCalls, 3);
});

test("admin setup/reset return production 404 before reading secret or touching DB; development secret guard remains active", async () => {
  resetMocks();
  const priorNodeEnv = process.env.NODE_ENV;
  const priorSecret = process.env.ADMIN_SETUP_SECRET;
  try {
    process.env.NODE_ENV = "production";
    delete process.env.ADMIN_SETUP_SECRET;
    const shouldNotReadJson = { url: "http://localhost/api/admin/setup", headers: new Headers(), json: async () => assert.fail("production guard must precede body/secret access") };
    assert.equal((await setupPost(shouldNotReadJson)).status, 404);
    shouldNotReadJson.url = "http://localhost/api/admin/reset-admin";
    assert.equal((await resetAdminPost(shouldNotReadJson)).status, 404);
    assert.equal(globalThis.__securityDbCalls, 0);
    assert.equal(globalThis.__securityRateCalls, 0);

    process.env.NODE_ENV = "development";
    process.env.ADMIN_SETUP_SECRET = "test-only-secret";
    assert.equal((await setupPost(request("http://localhost/api/admin/setup", { email: "admin@example.test", password: "not-real", name: "Mock", secret: "wrong" }))).status, 403);
    assert.equal((await resetAdminPost(request("http://localhost/api/admin/reset-admin", { secret: "wrong" }))).status, 403);
    assert.equal(globalThis.__securityDbCalls, 0);
  } finally {
    if (priorNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = priorNodeEnv;
    if (priorSecret === undefined) delete process.env.ADMIN_SETUP_SECRET; else process.env.ADMIN_SETUP_SECRET = priorSecret;
  }
});

test("application POST ignores all client price fields and persists server-calculated total/deposit", async () => {
  resetMocks();
  const response = await createApplication(request("http://localhost/api/applications", {
    productId: "svc", applicant: { name: "Test Customer", email: "customer@example.test" }, consent: true, answers: [],
    paymentMethod: "bankTransfer", amount: 1, total: 2, price: 3, deposit: 4,
  }));
  assert.equal(response.status, 201);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const result = await responseBody(response);
  assert.equal(result.payment.amount, 25);
  assert.equal(globalThis.__securitySavedApplication.service.pricing.total, 100);
  assert.equal(globalThis.__securitySavedApplication.payment.amount, 25);
});

test("application quote ignores client amount/total/price/deposit and returns server calculation", async () => {
  resetMocks();
  const response = await quoteApplication(request("http://localhost/api/applications/quote", {
    productId: "svc", amount: 1, total: 2, price: 3, deposit: 4,
  }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual((await responseBody(response)).amount, {
    quoteRequested: false, base: 100, vat: 0, fee: 0, total: 100, deposit: 25, currency: "SAR",
  });
});

test("a previously displayed catalogue price is not trusted by quote or application submission", async () => {
  resetMocks();
  const displayedQuote = await quoteApplication(request("http://localhost/api/applications/quote", { productId: "svc" }));
  assert.equal((await responseBody(displayedQuote)).amount.total, 100);

  globalThis.__securityConfig.pricing.basePrice = 240;
  const freshQuote = await quoteApplication(request("http://localhost/api/applications/quote", { productId: "svc" }));
  assert.equal((await responseBody(freshQuote)).amount.total, 240);

  const submitted = await createApplication(request("http://localhost/api/applications", {
    productId: "svc", applicant: { name: "Test Customer", email: "customer@example.test" }, consent: true, answers: [],
    paymentMethod: "bankTransfer", amount: 100, total: 100, price: 100, deposit: 25,
  }));
  assert.equal(submitted.status, 201);
  assert.equal(submitted.headers.get("cache-control"), "no-store");
  assert.equal(globalThis.__securitySavedApplication.service.pricing.total, 240);
  assert.equal(globalThis.__securitySavedApplication.payment.amount, 60);
});
