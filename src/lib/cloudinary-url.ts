/** Client-safe helpers for Cloudinary delivery URLs (no secrets here). */
export const isCloudinaryUrl = (src: string) => /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(src);

/**
 * Adds automatic format (WebP/AVIF) and quality plus a width cap, so phones do not download full-size photos.
 * URLs that already carry transformations are left alone.
 */
export function optimizeCloudinaryUrl(src: string, width = 1200) {
  if (!isCloudinaryUrl(src)) return src;
  const marker = "/image/upload/";
  const i = src.indexOf(marker) + marker.length;
  const rest = src.slice(i);
  if (/^(?:[a-z]{1,3}_[^/]+,?)+\//.test(rest) && !/^v\d+\//.test(rest)) return src;
  return `${src.slice(0, i)}f_auto,q_auto,c_limit,w_${width}/${rest}`;
}
