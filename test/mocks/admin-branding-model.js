const Branding = {
  findOne() { return { lean: async () => { const state=globalThis.__brandingMock; if (state.dbError) throw state.dbError; return state.record; } }; },
  async findOneAndUpdate(filter, update, options) {
    const state=globalThis.__brandingMock;
    if (state.dbError) throw state.dbError;
    state.updates.push({ filter, update, options });
    state.record = { ...(state.record || {}), ...update.$set };
    return state.record;
  },
};
export default Branding;
