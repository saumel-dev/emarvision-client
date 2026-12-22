const serviceConfig = {
  findOne() { return { select() { return this; }, lean: async () => globalThis.__securityConfig || null }; },
};
export default serviceConfig;
