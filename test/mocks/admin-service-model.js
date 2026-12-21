const ServiceConfig = {
  findOne() { return { select() { return { lean: async () => null }; } }; },
};
export default ServiceConfig;
