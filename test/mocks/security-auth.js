export const auth = {
  handler: async () => new Response("auth mock"),
  api: { createUser: async () => ({ id: "mock-admin" }) },
};
export async function connectAuthDB() {
  globalThis.__securityAuthDbCalls = (globalThis.__securityAuthDbCalls || 0) + 1;
}
