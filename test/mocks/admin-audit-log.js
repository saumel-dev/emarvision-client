const AuditLog = {
  async create(event) {
    const state = globalThis.__adminAuditLogMock ??= { entries: [] };
    if (state.create) return state.create(event);
    if (state.error) throw state.error;
    state.entries.push(event);
    return event;
  },
  async countDocuments() {
    const state = globalThis.__adminAuditLogMock ??= { entries: [] };
    state.countCalls = (state.countCalls || 0) + 1;
    if (state.dbError) throw state.dbError;
    return state.total ?? state.entries.length;
  },
  find(filter) {
    const state = globalThis.__adminAuditLogMock ??= { entries: [] };
    state.filter = filter;
    const query = {
      sort(value) { state.sort = value; return query; },
      skip(value) { state.skip = value; return query; },
      limit(value) { state.limit = value; return query; },
      lean: async () => {
        if (state.dbError) throw state.dbError;
        return state.entries.slice(state.skip || 0, (state.skip || 0) + (state.limit || 50));
      },
    };
    return query;
  },
};

export default AuditLog;
