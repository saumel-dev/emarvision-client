const application = { create: async (value) => { globalThis.__securitySavedApplication = value; return { ...value, _id: { toString: () => "mock-application" } }; } };
export default application;
