import { createHash } from "node:crypto";

/**
 * What each kind of upload is allowed to do. The client only names the kind;
 * folder and incoming transformation are fixed here and covered by the signature,
 * so a browser cannot change them.
 */
export const UPLOAD_KINDS = {
  // Keep the whole photo; the square crop happens at display time (centered), so it can change later.
  avatar: { folder: "trip-app/avatars", transformation: "c_limit,w_1024,h_1024" },
  cover: { folder: "trip-app/covers", transformation: "c_limit,w_1600,h_1600" },
  moment: { folder: "trip-app/moments", transformation: "c_limit,w_2048,h_2048" },
  receipt: { folder: "trip-app/receipts", transformation: "c_limit,w_1600,h_1600" },
  place: { folder: "trip-app/places", transformation: "c_limit,w_2048,h_2048" },
} as const;

export type UploadKind = keyof typeof UPLOAD_KINDS;

export function isUploadKind(v: unknown): v is UploadKind {
  return typeof v === "string" && v in UPLOAD_KINDS;
}

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET");
  }
  return { cloudName, apiKey, apiSecret };
}

/** Cloudinary signature: sorted `k=v` pairs joined by `&`, then the secret, SHA-1 hex. */
function sign(params: Record<string, string | number>, secret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1")
    .update(toSign + secret)
    .digest("hex");
}

export function signUpload(kind: UploadKind) {
  const { cloudName, apiKey, apiSecret } = config();
  const params = {
    allowed_formats: "jpg,jpeg,png,webp,heic",
    folder: UPLOAD_KINDS[kind].folder,
    timestamp: Math.floor(Date.now() / 1000),
    transformation: UPLOAD_KINDS[kind].transformation,
  };
  return {
    cloudName,
    apiKey,
    ...params,
    signature: sign(params, apiSecret),
  };
}

/** Delete an asset (e.g. the old avatar after a new one is saved). */
export async function destroyAsset(publicId: string) {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature: sign({ public_id: publicId, timestamp }, apiSecret),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: "POST",
    body,
  });
  return res.ok;
}
