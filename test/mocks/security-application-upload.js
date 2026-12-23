const applicationUpload = {
  find(filter) {
    return { lean: async () => {
      if (globalThis.__securityUploadFindGate) await globalThis.__securityUploadFindGate;
      return (globalThis.__securityUploads || []).filter((item) => filter._id.$in.includes(String(item._id)) && item.ownerHash === filter.ownerHash && item.serviceId === filter.serviceId && item.consumedBy === null && item.expiresAt > Date.now()).map((item) => ({ ...item, _id: { toString: () => String(item._id) } }));
    } };
  },
  async updateMany(filter, update) {
    let modifiedCount = 0;
    for (const item of globalThis.__securityUploads || []) {
      const idMatches = !filter._id || filter._id.$in.includes(String(item._id));
      if (idMatches && (filter.ownerHash === undefined || item.ownerHash === filter.ownerHash) && (filter.consumedBy === undefined || item.consumedBy === filter.consumedBy) && (filter.expiresAt === undefined || item.expiresAt > filter.expiresAt.$gt.getTime())) {
        if (filter.consumedBy === null && item.consumedBy !== null) continue;
        item.consumedBy = update.$set.consumedBy;
        modifiedCount += 1;
      }
    }
    return { modifiedCount };
  },
};
export default applicationUpload;
