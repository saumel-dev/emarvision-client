const CLOUDINARY_HOST = "res.cloudinary.com";
const PUBLIC_IMAGE_UPLOAD = "/image/upload/";

export function canTransformCloudinaryImage(src) {
  if (typeof src !== "string") return false;

  try {
    const url = new URL(src);
    if (url.protocol !== "https:" || url.hostname !== CLOUDINARY_HOST) return false;
    if (url.username || url.password || url.search || url.hash) return false;

    const uploadIndex = url.pathname.indexOf(PUBLIC_IMAGE_UPLOAD);
    if (uploadIndex < 0) return false;

    // Admin uploads include a version segment directly after /image/upload/.
    // Requiring it excludes existing transformations and ambiguous URLs.
    const firstAssetSegment = url.pathname.slice(uploadIndex + PUBLIC_IMAGE_UPLOAD.length).split("/")[0];
    return /^v\d+$/.test(firstAssetSegment);
  } catch {
    return false;
  }
}

export function cloudinaryImageLoader({ src, width }) {
  if (!canTransformCloudinaryImage(src)) return src;

  const url = new URL(src);
  const uploadPath = `${PUBLIC_IMAGE_UPLOAD}f_auto,q_auto,c_limit,w_${Math.max(1, Math.round(width))}/`;
  url.pathname = url.pathname.replace(PUBLIC_IMAGE_UPLOAD, uploadPath);
  return url.toString();
}
