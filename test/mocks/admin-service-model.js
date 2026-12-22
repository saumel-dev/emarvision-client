const ServiceConfig = {
  find() { return { select() { return { lean: async () => globalThis.__adminServiceMock.list || [] }; } }; },
  findOneAndUpdate(_filter, update) {
    const state = globalThis.__adminServiceMock;
    if (update.$setOnInsert) state.config ??= update.$setOnInsert;
    return { lean: async () => state.config };
  },
  async updateOne(_filter, update) {
    globalThis.__adminServiceMock.config = { ...globalThis.__adminServiceMock.config, ...update.$set };
    return { matchedCount: 1 };
  },
  findOne() { return { select() { return { lean: async () => globalThis.__adminServiceMock.config }; }, lean: async () => globalThis.__adminServiceMock.config }; },
};
export default ServiceConfig;
