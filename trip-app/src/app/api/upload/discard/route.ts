import { destroyAsset } from "@/lib/cloudinary";
import { readTable } from "@/lib/db/sheets";
import { listUsers } from "@/lib/db/users";

/**
 * POST { publicId } — delete an avatar, tour cover, receipt, moment or album photo that was uploaded but never saved
 * (picked another photo, or left the form). Open to anonymous callers because sign-up
 * uploads an avatar before an account exists, so it only ever deletes images that no
 * row references: it cannot remove anyone's real avatar or a tour's real cover.
 * Accepts JSON or a sendBeacon text body.
 */
export async function POST(request: Request) {
  const publicId = await request
    .text()
    .then((t) => String(JSON.parse(t).publicId ?? ""))
    .catch(() => "");
  const folder = publicId.match(/^trip-app\/(avatars|covers|receipts|moments|places)\/[\w-]+$/)?.[1];
  if (!folder) return Response.json({ error: "Invalid publicId" }, { status: 400 });

  const inUse =
    folder === "avatars"
      ? (await listUsers()).some((u) => u.avatarPublicId === publicId)
      : folder === "covers"
        ? (await readTable("Tours")).some((t) => t.coverPublicId === publicId)
        : folder === "receipts"
          ? (await readTable("Expenses")).some((e) => e.receiptPublicId === publicId)
          : folder === "places"
            ? (await readTable("PlacePhotos")).some((p) => p.publicId === publicId)
            : (await readTable("Moments")).some((m) => m.images.includes(`"${publicId}"`)) ||
              (await readTable("PlacePhotos")).some((p) => p.publicId === publicId); // synced into an album
  if (inUse) return Response.json({ ok: false, reason: "in-use" });
  return Response.json({ ok: await destroyAsset(publicId) });
}
