export const auth = {
  handler: async (request) => {
    globalThis.__securityAuthRequests ??= [];
    globalThis.__securityAuthRequests.push(new URL(request.url).pathname);
    return new Response("auth mock");
  },
  api: { createUser: async () => ({ id: "mock-admin" }) },
};
export async function connectAuthDB() {
  globalThis.__securityAuthDbCalls = (globalThis.__securityAuthDbCalls || 0) + 1;
}
