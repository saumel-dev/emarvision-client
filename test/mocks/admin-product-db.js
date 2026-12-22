export async function connectDB() {
  const error = globalThis.__adminCategoryMock?.dbError || globalThis.__adminServiceMock?.dbError || globalThis.__adminClientMock?.dbError || globalThis.__adminProjectMock?.dbError || globalThis.__adminInquiryMock?.dbError;
  if (error) throw error;
}
