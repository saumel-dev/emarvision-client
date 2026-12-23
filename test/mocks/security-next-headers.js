export async function cookies() { return { get: (name) => name === "emv_upload_owner" && globalThis.__securityUploadOwner ? { value: globalThis.__securityUploadOwner } : undefined }; }
export async function headers() { return new Headers(); }
