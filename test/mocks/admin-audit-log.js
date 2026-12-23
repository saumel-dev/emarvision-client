const AuditLog = {
  async create(event) {
    const state = globalThis.__adminAuditLogMock ??= { entries: [] };
    if (state.create) return state.create(event);
    if (state.error) throw state.error;
    state.entries.push(event);
    return event;
  },
};

export default AuditLog;
