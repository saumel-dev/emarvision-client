const Application = {
  find(filter) {
    const state = globalThis.__adminApplicationMock;
    state.lastFilter = filter;
    const query = { select() { return query; }, sort() { return query; }, skip() { return query; }, limit() { return query; }, lean: async () => state.list || [] };
    return query;
  },
  countDocuments: async (filter) => {
    globalThis.__adminApplicationMock.countFilter = filter;
    return globalThis.__adminApplicationMock.total || 0;
  },
  findById(id) {
    const application = globalThis.__adminApplicationMock.byId?.[id] ?? null;
    const query = {
      select() { return query; },
      lean: async () => application,
      then: (resolve, reject) => Promise.resolve(application).then(resolve, reject),
    };
    return query;
  },
  findOneAndUpdate(filter) {
    const state = globalThis.__adminApplicationMock;
    state.emailQuery = filter;
    return { select() { return { lean: async () => Object.hasOwn(state, "emailReservation") ? state.emailReservation : ["failed", "skipped"].includes(state.emailStatus ?? "failed") ? { _id: filter._id } : null }; } };
  },
};
export default Application;
