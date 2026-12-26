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
  api: {
    createUser: async () => ({ id: "mock-admin" }),
    getSession: async () => globalThis.__securityAuthSession || null,
  },
};
export const authDB = {
  collection(name) {
    if (name !== "user") return {};
    return {
      findOne: async () => globalThis.__securityStoredUser || null,
      updateOne: async (filter, update) => {
        globalThis.__securityUserUpdates ??= [];
        globalThis.__securityUserUpdates.push({ filter, update });
        if (globalThis.__securityStoredUser) Object.assign(globalThis.__securityStoredUser, update.$set || {});
        return { matchedCount: 1, modifiedCount: 1 };
      },
    };
  },
};
export async function connectAuthDB() {
  globalThis.__securityAuthDbCalls = (globalThis.__securityAuthDbCalls || 0) + 1;
}
