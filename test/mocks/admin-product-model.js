const Product = {
  countDocuments: async () => globalThis.__adminProductMock.count ?? 0,
  async insertMany(documents) { globalThis.__adminProductMock.inserted = documents; return documents; },
  findOne() { return { select() { return { lean: async () => globalThis.__adminServiceMock?.product || null }; } }; },
  async create(value) { globalThis.__adminProductMock.created = value; return { _id: "saved", ...value }; },
  find(filter) {
    globalThis.__adminProductMock.lastFilter = filter;
    const query = {
      select() { return query; },
      sort() { return query; },
      lean: async () => globalThis.__adminProductMock.products || [],
      distinct: async () => globalThis.__adminProductMock.existingIds || [],
    };
    return query;
  },
  findById(id) {
    const application = globalThis.__adminApplicationMock?.byId?.[id] ?? globalThis.__adminProductMock.byId?.[id] ?? null;
    return {
      lean: async () => application,
      then: (resolve, reject) => Promise.resolve(application).then(resolve, reject),
    };
  },
  findByIdAndUpdate(id, update, options) {
    globalThis.__adminProductMock.updateCall = { id, update, options };
    return { lean: async () => globalThis.__adminProductMock.updatedProduct ?? null };
  },
  async findByIdAndDelete(id) { return globalThis.__adminProductMock.byId?.[id] ?? null; },
  async bulkWrite(operations) {
    const state = globalThis.__adminProductMock;
    if (state.bulkError) throw state.bulkError;
    state.bulkOperations = operations;
    return { modifiedCount: state.modifiedCount ?? operations.length };
  },
};
export default Product;
