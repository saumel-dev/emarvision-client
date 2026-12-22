export async function ensurePolicies() { return globalThis.__adminPolicyMock.list || []; }
export function filterClientInputClauses(clauses) { return clauses.filter((clause) => !/\[CLIENT_INPUT:/i.test(clause)); }
export function serializePolicy(value) { return { ...value, _id: String(value._id || "policy-id") }; }
