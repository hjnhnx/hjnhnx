export const DEFAULT_AVATAR = "/avatar-default.svg";

/** Insert a Cloudinary transformation into a delivery URL, e.g. "c_fill,w_96,h_96". */
export function cldUrl(url: string | undefined, transform: string) {
  if (!url) return url;
  return url.replace("/image/upload/", `/image/upload/${transform},f_auto,q_auto/`);
}
