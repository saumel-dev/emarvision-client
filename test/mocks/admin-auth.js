export async function requireAdmin() {
  return globalThis.__adminProductMock?.authResult || {};
}
