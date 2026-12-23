import { createHash } from "node:crypto";

export function signedAuthenticatedUrl(asset) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiSecret || !asset?.publicId || !asset?.version || !asset?.format || !["raw", "image"].includes(asset.resourceType)) throw new Error("Private document storage is unavailable.");
  const path = `v${asset.version}/${asset.publicId}.${asset.format}`;
  const signature = createHash("sha1").update(`${path}${apiSecret}`).digest("base64url").slice(0, 8);
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/${asset.resourceType}/authenticated/s--${signature}--/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function signedAuthenticatedDownloadUrl(asset, expiresAt = Math.floor(Date.now() / 1000) + 300) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret || !asset?.publicId || !asset?.format || !["raw", "image"].includes(asset.resourceType)) throw new Error("Private document storage is unavailable.");
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { expires_at: expiresAt, format: asset.format, public_id: asset.publicId, timestamp, type: "authenticated" };
  const body = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  const signature = createHash("sha1").update(`${body}${apiSecret}`).digest("hex");
  const query = new URLSearchParams({ ...params, api_key: apiKey, signature });
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${asset.resourceType}/download?${query}`;
}

export async function deleteAuthenticatedAsset(asset) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret || !asset?.publicId || !["raw", "image"].includes(asset.resourceType)) throw new Error("Private document storage is unavailable.");
  const params = { public_id: asset.publicId, timestamp: Math.floor(Date.now() / 1000), type: "authenticated", invalidate: "true" };
  const body = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  const signature = createHash("sha1").update(`${body}${apiSecret}`).digest("hex");
  const form = new URLSearchParams({ ...params, api_key: apiKey, signature });
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${asset.resourceType}/destroy`, { method: "POST", body: form, signal: AbortSignal.timeout(30_000) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.result !== "ok" && result.result !== "not found") throw new Error("Cloudinary document deletion failed.");
  return result.result === "ok";
}
