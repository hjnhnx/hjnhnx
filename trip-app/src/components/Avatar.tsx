import { cldUrl, DEFAULT_AVATAR } from "@/lib/cld-url";

export default function Avatar({ url, size = 40, alt = "" }: { url?: string; size?: number; alt?: string }) {
  const src = cldUrl(url, `c_fill,g_center,w_${size * 2},h_${size * 2}`) || DEFAULT_AVATAR;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="shrink-0 rounded-full bg-raised object-cover"
      style={{ width: size, height: size }}
    />
  );
}
