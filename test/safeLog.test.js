import test from "node:test";
import assert from "node:assert/strict";
import { safeErrorDetails, safeLog } from "../src/app/lib/safeLog.js";

test("safeErrorDetails masks PII-shaped text and omits stack and extra fields", () => {
  const error = Object.assign(new Error("Could not deliver to person@example.com at +1 (555) 123-4567"), {
    code: "EAUTH",
    requestBody: { name: "Private Name" },
    stack: "private stack trace",
  });
  const details = safeErrorDetails(error);
  assert.deepEqual(details, {
    name: "Error",
    code: "EAUTH",
    message: "Could not deliver to [redacted] at [redacted]",
  });
  assert.doesNotMatch(JSON.stringify(details), /person@example\.com|555|Private Name|private stack trace/);
});

test("safeErrorDetails truncates long messages", () => {
  const details = safeErrorDetails(new Error("A".repeat(200)));
  assert.equal(details.message.length, 120);
});

test("safeLog keeps the logger event and never passes raw error fields", () => {
  const calls = [];
  const logger = (...args) => calls.push(args);
  const error = Object.assign(new Error("Invalid email person@example.com"), { code: "EFAIL", stack: "private stack" });
  safeLog(logger, "Email task failed", error);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "Email task failed");
  assert.deepEqual(calls[0][1], { name: "Error", code: "EFAIL", message: "Invalid email [redacted]" });
  assert.doesNotMatch(JSON.stringify(calls), /person@example\.com|private stack/);
});
