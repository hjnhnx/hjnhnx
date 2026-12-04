import "server-only";
import { parseBirthday } from "./birthday";
import { isValidPhone, normalizePhone } from "./phone";

export type FormState = { error?: string; ok?: boolean; message?: string };

const SOCIALS = ["tiktok", "instagram", "facebook", "x"] as const;

function str(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

/** Only accept avatars that our signed upload produced. */
function validAvatar(url: string, publicId: string) {
  if (!url && !publicId) return true;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  return (
    url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) &&
    publicId.startsWith("trip-app/avatars/")
  );
}

/** Parse + validate the shared profile fields. Returns an error string or the clean values. */
export function parseProfile(form: FormData) {
  const values = {
    name: str(form, "name"),
    phone: normalizePhone(str(form, "phone")),
    birthday: str(form, "birthday"),
    avatarUrl: str(form, "avatarUrl"),
    avatarPublicId: str(form, "avatarPublicId"),
    joinedSince: str(form, "joinedSince"),
    tiktok: str(form, "tiktok"),
    instagram: str(form, "instagram"),
    facebook: str(form, "facebook"),
    x: str(form, "x"),
  };
  if (!values.name) return { error: "Vui lòng nhập tên" } as const;
  if (values.name.length > 60) return { error: "Tên tối đa 60 ký tự" } as const;
  if (!isValidPhone(values.phone)) return { error: "Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0)" } as const;
  if (!values.birthday) return { error: "Vui lòng nhập ngày sinh (ngày/tháng)" } as const;
  const birthday = parseBirthday(values.birthday);
  if (!birthday) return { error: "Ngày sinh không hợp lệ. Nhập dạng ngày/tháng, có thể thêm năm: 20/05 hoặc 20/05/1995" } as const;
  values.birthday = birthday;
  if (values.joinedSince) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(values.joinedSince)) return { error: "Thời điểm tham gia không hợp lệ" } as const;
    if (values.joinedSince > new Date().toISOString().slice(0, 7)) {
      return { error: "Thời điểm tham gia không thể ở tương lai" } as const;
    }
  }
  if (!validAvatar(values.avatarUrl, values.avatarPublicId)) return { error: "Ảnh đại diện không hợp lệ" } as const;
  for (const s of SOCIALS) if (values[s].length > 200) return { error: "Link mạng xã hội quá dài" } as const;
  return { values } as const;
}

export function parseNewPassword(form: FormData) {
  const password = String(form.get("newPassword") ?? "");
  const confirm = String(form.get("confirmPassword") ?? "");
  if (password.length < 6) return { error: "Mật khẩu tối thiểu 6 ký tự" } as const;
  if (password.length > 72) return { error: "Mật khẩu tối đa 72 ký tự" } as const;
  if (password !== confirm) return { error: "Mật khẩu nhập lại không khớp" } as const;
  return { password } as const;
}
