export const MAX_ADMIN_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_ADMIN_IMAGE_DIMENSION = 6000;
export const MAX_ADMIN_UPLOAD_REQUEST_BYTES = 4.5 * 1024 * 1024;
export const ADMIN_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const SIGNATURES = [
  { type: "image/jpeg", matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", matches: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { type: "image/webp", matches: (b) => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
  { type: "image/gif", matches: (b) => b.length >= 6 && ["GIF87a", "GIF89a"].includes(b.toString("ascii", 0, 6)) },
];

function pngDimensions(bytes) {
  if (bytes.length < 24 || bytes.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function jpegDimensions(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
    if (offset >= bytes.length) return null;
    const marker = bytes[offset++];
    if (marker === 0xd9 || marker === 0xda) return null;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) return null;
    const segmentLength = bytes.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return null;
    if (frameMarkers.has(marker)) {
      if (segmentLength < 7) return null;
      return { height: bytes.readUInt16BE(offset + 3), width: bytes.readUInt16BE(offset + 5) };
    }
    offset += segmentLength;
  }
  return null;
}

function webpDimensions(bytes) {
  if (bytes.length < 25 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = bytes.toString("ascii", 12, 16);
  if (chunk === "VP8X" && bytes.length >= 30) {
    return {
      width: 1 + bytes.readUIntLE(24, 3),
      height: 1 + bytes.readUIntLE(27, 3),
    };
  }
  if (chunk === "VP8 " && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 0x2f) {
    return {
      width: 1 + bytes[21] + ((bytes[22] & 0x3f) << 8),
      height: 1 + (bytes[22] >> 6) + (bytes[23] << 2) + ((bytes[24] & 0x0f) << 10),
    };
  }
  return null;
}

function imageDimensions(bytes, type) {
  if (type === "image/png") return pngDimensions(bytes);
  if (type === "image/jpeg") return jpegDimensions(bytes);
  if (type === "image/webp") return webpDimensions(bytes);
  if (type === "image/gif" && bytes.length >= 10) {
    return { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) };
  }
  return null;
}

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
  const dimensions = imageDimensions(bytes, signature.type);
  if (!dimensions || dimensions.width < 1 || dimensions.height < 1) {
    return "Could not read image dimensions.";
  }
  if (dimensions.width > MAX_ADMIN_IMAGE_DIMENSION || dimensions.height > MAX_ADMIN_IMAGE_DIMENSION) {
    return "Image dimensions must be 6000 pixels or smaller per side.";
  }
  return null;
}

export function logAdminImageProviderFailure(status, logger = console.error) {
  logger("Admin image upload provider failed.", { status });
  return { error: "Image upload failed." };
}
