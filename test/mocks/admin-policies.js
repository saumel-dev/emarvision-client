export async function ensurePolicies() { return globalThis.__adminPolicyMock.list || []; }
export function serializePolicy(value) { return { ...value, _id: String(value._id || "policy-id") }; }
