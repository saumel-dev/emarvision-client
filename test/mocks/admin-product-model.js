const Product = {
  findOne() { return { select() { return { lean: async () => globalThis.__adminServiceMock?.product || null }; } }; },
  async create(value) { globalThis.__adminProductMock.created = value; return { _id: "saved", ...value }; },
  find() { return { sort() { return { lean: async () => globalThis.__adminProductMock.products || [] }; } }; },
  findById(id) { return { lean: async () => globalThis.__adminProductMock.byId?.[id] ?? null }; },
  findByIdAndUpdate(id, update, options) {
    globalThis.__adminProductMock.updateCall = { id, update, options };
    return { lean: async () => globalThis.__adminProductMock.updatedProduct ?? null };
  },
  async findByIdAndDelete(id) { return globalThis.__adminProductMock.byId?.[id] ?? null; },
};
export default Product;
