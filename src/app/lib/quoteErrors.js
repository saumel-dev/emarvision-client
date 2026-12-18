const SAFE_PRICING_INPUT_ERRORS = new Set([
  "Selected package is unavailable.",
  "Select a package.",
]);

export function getQuoteCalculationError(error, logError = console.error) {
  const isInputError = SAFE_PRICING_INPUT_ERRORS.has(error?.message);
  if (!isInputError) {
    // Only log the calculation error; never include the request or applicant data.
    logError("Application quote calculation failed:", error);
  }

  return {
    status: 400,
    body: { error: isInputError ? error.message : "Could not calculate the price." },
  };
}
