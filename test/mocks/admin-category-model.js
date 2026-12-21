const Category = {
  find() { return { sort() { return { lean: async () => globalThis.__adminCategoryMock?.list || [] }; } }; },
  findOne() { return { lean: async () => globalThis.__adminCategoryMock?.existing || null }; },
  async create(value) {
    const error = globalThis.__adminCategoryMock?.createError;
    if (error) throw error;
    globalThis.__adminCategoryMock.created = value;
    return { _id: "category-id", ...value };
  },
};
export default Category;
