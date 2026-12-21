export async function connectDB() {
  const error = globalThis.__adminCategoryMock?.dbError || globalThis.__adminServiceMock?.dbError;
  if (error) throw error;
}
