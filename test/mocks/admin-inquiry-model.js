const Inquiry = {
  find(filter) {
    const state = globalThis.__adminInquiryMock;
    state.lastFilter = filter;
    const query = {
      sort() { return query; },
      skip(value) { state.skip = value; return query; },
      limit(value) { state.limit = value; return query; },
      lean: async () => state.list || [],
    };
    return query;
  },
  countDocuments: async () => globalThis.__adminInquiryMock.total || 0,
  findById(id) { return { lean: async () => globalThis.__adminInquiryMock.byId?.[id] ?? null }; },
  findByIdAndUpdate(id, update, options) {
    globalThis.__adminInquiryMock.patchCall = { id, update, options };
    return { lean: async () => globalThis.__adminInquiryMock.updated ?? null };
  },
  async findByIdAndDelete(id) { return globalThis.__adminInquiryMock.byId?.[id] ?? null; },
  findOneAndUpdate(filter, update, options) {
    const state = globalThis.__adminInquiryMock;
    state.emailCall = { filter, update, options };
    return { select() { return { lean: async () => Object.hasOwn(state, "emailReservation") ? state.emailReservation : { _id: filter._id } }; } };
  },
};
export default Inquiry;
