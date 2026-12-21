const Product = {
  findOne() { return { select() { return { lean: async () => globalThis.__adminServiceMock?.product || null }; } }; },
  async create(value) { globalThis.__adminProductMock.created = value; return { _id: "saved", ...value }; },
  find() {
    const query = {
      sort() { return query; },
      lean: async () => globalThis.__adminProductMock.products || [],
      distinct: async () => globalThis.__adminProductMock.existingIds || [],
    };
    return query;
  },
  findById(id) { return { lean: async () => globalThis.__adminProductMock.byId?.[id] ?? null }; },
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
