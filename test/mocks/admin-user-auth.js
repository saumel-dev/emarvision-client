export const auth = {
  api: {
    createUser: async (input) => globalThis.__adminUserMock.createUser(input),
    banUser: async (input) => globalThis.__adminUserMock.banUser(input),
    unbanUser: async (input) => globalThis.__adminUserMock.unbanUser(input),
  },
};

export const authDB = {
  collection(name) {
    return name === "user" ? globalThis.__adminUserMock.users : globalThis.__adminUserMock.locks;
  },
};

export async function connectAuthDB() {}
