const Company = {
  findOne() { return { lean: async () => globalThis.__adminCompanyMock.value || null }; },
  findOneAndUpdate(_filter, update) {
    globalThis.__adminCompanyMock.update = update.$set;
    const value = { ...update.$set };
    return { lean: async () => value };
  },
};
export default Company;
