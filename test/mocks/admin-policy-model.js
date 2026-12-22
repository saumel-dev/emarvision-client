const Policy = {
  findOneAndUpdate(filter, update) {
    globalThis.__adminPolicyMock.update = update;
    const stored = { _id: "policy-id", slug: filter.slug, ...update.$set, version: 2, toObject() { return { _id: this._id, slug: filter.slug, ...update.$set, version: 2 }; } };
    return Promise.resolve(globalThis.__adminPolicyMock.missing ? null : stored);
  },
};
export default Policy;
