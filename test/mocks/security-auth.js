export const auth = {
  handler: async (request) => {
    globalThis.__securityAuthRequests ??= [];
    globalThis.__securityAuthRequests.push(new URL(request.url).pathname);
    const pathname = decodeURIComponent(new URL(request.url).pathname).replace(/\/{2,}/g, "/").replace(/\/+$/, "");
    if (request.method === "POST" && pathname.endsWith("/change-password")) {
      globalThis.__securityAuthBodies ??= [];
      globalThis.__securityAuthBodies.push(await request.json());
    }
    return new Response("auth mock");
  },
  api: { createUser: async () => ({ id: "mock-admin" }) },
};
export async function connectAuthDB() {
  globalThis.__securityAuthDbCalls = (globalThis.__securityAuthDbCalls || 0) + 1;
}
