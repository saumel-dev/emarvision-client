export async function requireAdmin() {
  return globalThis.__adminProductMock?.authResult || {};
}

export async function requireOwner() {
  return globalThis.__adminProductMock?.authResult || {};
}
