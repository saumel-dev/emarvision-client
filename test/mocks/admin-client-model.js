const Client = {
  find() { return { sort() { return { lean: async () => globalThis.__adminClientMock.clients || [] }; } }; },
  aggregate: async () => globalThis.__adminClientMock.counts || [],
  findById(id) { return { lean: async () => globalThis.__adminClientMock.byId?.[id] ?? null }; },
  async create(value) { globalThis.__adminClientMock.created = value; return { _id: "client-created", ...value }; },
  findByIdAndUpdate(id, value, options) {
    globalThis.__adminClientMock.updateCall = { id, value, options };
    return { lean: async () => globalThis.__adminClientMock.updated ?? null };
  },
  async findByIdAndDelete(id) { globalThis.__adminClientMock.deletedId = id; return globalThis.__adminClientMock.byId?.[id] ?? null; },
};
export default Client;
