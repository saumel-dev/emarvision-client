import test from "node:test";
import assert from "node:assert/strict";
import { getQuoteCalculationError } from "../src/app/lib/quoteErrors.js";

test("unexpected quote errors are logged server-side and hidden from the client", async () => {
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);

  try {
    const response = getQuoteCalculationError(new Error("internal pricing detail"), (...args) => logged.push(args));
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: "Could not calculate the price." });
    assert.equal(logged.length, 1);
    assert.equal(logged[0][0], "Application quote calculation failed:");
    assert.equal(logged[0][1].message, "internal pricing detail");
    assert.doesNotMatch(JSON.stringify(logged), /applicant name|phone|email/i);
  } finally {
    console.error = originalError;
  }
});

test("known quote input errors keep their safe specific messages", async () => {
  const originalError = console.error;
  console.error = () => assert.fail("input validation errors should not be logged");
  try {
    for (const message of ["Selected package is unavailable.", "Select a package."]) {
      const response = getQuoteCalculationError(new Error(message), console.error);
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: message });
    }
  } finally {
    console.error = originalError;
  }
});
