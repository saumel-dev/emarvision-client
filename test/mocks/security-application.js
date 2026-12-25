const application = {
  findOne(filter) {
    const match = () => typeof filter.idempotencyKey === "string" ? (globalThis.__securityApplications || []).find((item) => item.idempotencyKey === filter.idempotencyKey) || null : filter.trackingCode || filter.$or ? globalThis.__securityCheckoutApplication || null : null;
    const query = { lean: async () => match(), then: (resolve, reject) => Promise.resolve(match()).then(resolve, reject) };
    return query;
  },
  async create(value) {
    if (globalThis.__securityCreateGate) await globalThis.__securityCreateGate;
    globalThis.__securityApplications ||= [];
    if (value.idempotencyKey && globalThis.__securityApplications.some((item) => item.idempotencyKey === value.idempotencyKey)) {
      const error = new Error("duplicate key");
      error.code = 11000;
      throw error;
    }
    if (globalThis.__securityFailNextCreate) {
      globalThis.__securityFailNextCreate = false;
      throw new Error("mock create failure");
    }
    const saved = { ...value, _id: { toString: () => `mock-application-${globalThis.__securityApplications.length + 1}` } };
    globalThis.__securityApplications.push(saved);
    globalThis.__securitySavedApplication = saved;
    return saved;
  },
};
export default application;
