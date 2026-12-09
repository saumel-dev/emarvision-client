import { createHash } from "node:crypto";

export function signedAuthenticatedUrl(asset) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiSecret || !asset?.publicId || !asset?.version || !asset?.format || !["raw", "image"].includes(asset.resourceType)) throw new Error("Private document storage is unavailable.");
  const path = `v${asset.version}/${asset.publicId}.${asset.format}`;
  const signature = createHash("sha1").update(`${path}${apiSecret}`).digest("base64url").slice(0, 8);
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/${asset.resourceType}/authenticated/s--${signature}--/${path.split("/").map(encodeURIComponent).join("/")}`;
}
