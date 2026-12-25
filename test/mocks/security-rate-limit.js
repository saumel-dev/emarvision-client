import { requestAddress } from "../../src/app/lib/rateLimit.js";

export async function rateLimit(key, limit) {
  globalThis.__securityRateCalls = (globalThis.__securityRateCalls || 0) + 1;
  globalThis.__securityRateKeys ||= [];
  globalThis.__securityRateKeys.push(key);
  if (globalThis.__securityRateLimitResult === false) return false;
  const count = (globalThis.__securityRateCounts?.get(key) || 0) + 1;
  globalThis.__securityRateCounts ||= new Map();
  globalThis.__securityRateCounts.set(key, count);
  return count <= limit;
}
export { requestAddress };
