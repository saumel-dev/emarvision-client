export async function connectDB() {
  globalThis.__adminDbCalls = (globalThis.__adminDbCalls || 0) + 1;
  const error = globalThis.__adminCategoryMock?.dbError || globalThis.__adminServiceMock?.dbError || globalThis.__adminClientMock?.dbError || globalThis.__adminProjectMock?.dbError || globalThis.__adminInquiryMock?.dbError || globalThis.__adminApplicationMock?.dbError || globalThis.__adminPolicyMock?.dbError || globalThis.__adminCompanyMock?.dbError;
  if (error) throw error;
}
