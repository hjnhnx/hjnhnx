import { getCurrentUser } from "@/lib/auth";
import { isUploadKind, signUpload } from "@/lib/cloudinary";

/**
 * POST { kind: "avatar" | "cover" | "moment" | "receipt" | "place" }
 * Returns the fields the browser sends straight to Cloudinary.
 * "avatar" stays open because the sign-up form uploads before an account exists;
 * every other kind needs a logged-in user.
 */
export async function POST(request: Request) {
  const { kind } = await request.json().catch(() => ({}));
  if (!isUploadKind(kind)) {
    return Response.json({ error: "Invalid kind" }, { status: 400 });
  }
  if (kind !== "avatar" && !(await getCurrentUser())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return Response.json(signUpload(kind));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Upload is not configured" }, { status: 500 });
  }
}
