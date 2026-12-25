function receipts() {
  globalThis.__mpgsWebhookReceipts ||= new Map();
  return globalThis.__mpgsWebhookReceipts;
}

const Receipt = {
  findOne(filter) {
    const value = receipts().get(filter.notificationId) || null;
    return { then: (resolve, reject) => Promise.resolve(value).then(resolve, reject) };
  },
  async create(value) {
    if (receipts().has(value.notificationId)) {
      const error = new Error("duplicate notification");
      error.code = 11000;
      throw error;
    }
    const doc = { ...value, _id: value.notificationId, async save() { receipts().set(this.notificationId, this); } };
    receipts().set(doc.notificationId, doc);
    return doc;
  },
  async findOneAndUpdate(filter, update) {
    const doc = [...receipts().values()].find((item) => String(item._id) === String(filter._id) && item.orderId === filter.orderId && (item.state === "retry" || (item.state === "processing" && item.processingAt <= filter.$or[1].processingAt.$lte)));
    if (!doc) return null;
    Object.assign(doc, update.$set);
    return doc;
  },
};

export default Receipt;
