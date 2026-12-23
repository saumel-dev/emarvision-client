export function signedAuthenticatedUrl() { return "https://res.cloudinary.com/mock/s--signature--/private-document.pdf"; }
export function signedAuthenticatedDownloadUrl() { return "https://api.cloudinary.com/v1_1/mock/raw/download?signature=mock"; }
export async function deleteAuthenticatedAsset(asset) {
  const state = globalThis.__adminApplicationMock;
  state.cloudDeletes = [...(state.cloudDeletes || []), asset.publicId];
  const result = state.cloudDeleteResults?.[asset.publicId] ?? true;
  if (result instanceof Error) throw result;
  return result;
}
