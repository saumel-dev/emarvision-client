const Project = {
  aggregate: async () => globalThis.__adminClientMock?.counts || [],
  find(filter) { return { sort() { return { lean: async () => globalThis.__adminProjectMock.projects || [] }; } }; },
  async create(value) { globalThis.__adminProjectMock.created = value; return { _id: "project-created", ...value }; },
  findByIdAndUpdate(id, value, options) {
    globalThis.__adminProjectMock.updateCall = { id, value, options };
    return { lean: async () => globalThis.__adminProjectMock.updated ?? null };
  },
  async findByIdAndDelete(id) { return globalThis.__adminProjectMock.byId?.[id] ?? null; },
  async deleteMany(filter) { globalThis.__adminProjectMock.deleteManyFilter = filter; return { deletedCount: 1 }; },
};
export default Project;
