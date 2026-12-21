export const MAX_ADMIN_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_ADMIN_UPLOAD_REQUEST_BYTES = 4.5 * 1024 * 1024;
export const ADMIN_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const SIGNATURES = [
  { type: "image/jpeg", matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", matches: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { type: "image/webp", matches: (b) => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
  { type: "image/gif", matches: (b) => b.length >= 6 && ["GIF87a", "GIF89a"].includes(b.toString("ascii", 0, 6)) },
];

export function getAdminUploadRequestSizeError(contentLength) {
  if (!contentLength) return null;
  const bytes = Number(contentLength);
  return Number.isFinite(bytes) && bytes > MAX_ADMIN_UPLOAD_REQUEST_BYTES
    ? "Image must be 4 MB or smaller."
    : null;
}

export async function validateAdminImageFile(file) {
  if (file.size > MAX_ADMIN_IMAGE_BYTES) return "Image must be 4 MB or smaller.";
  const bytes = Buffer.from(await file.arrayBuffer());
  const signature = SIGNATURES.find((candidate) => candidate.matches(bytes));
  if (!signature) {
    return "Upload a valid JPEG, PNG, WebP, or GIF image.";
  }
  return null;
}

export function logAdminImageProviderFailure(status, logger = console.error) {
  logger("Admin image upload provider failed.", { status });
  return { error: "Image upload failed." };
}
