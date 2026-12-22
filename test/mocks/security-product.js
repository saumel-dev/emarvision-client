const product = {
  findOne() { return { select() { return this; }, lean: async () => globalThis.__securityProduct || null }; },
};
export default product;
