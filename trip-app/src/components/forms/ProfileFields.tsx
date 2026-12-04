"use client";

import { useState } from "react";
import AvatarPicker from "@/components/AvatarPicker";
import { Field, SectionTitle } from "@/components/ui";
import BirthdayField from "./BirthdayField";
import MonthYearField from "./MonthYearField";
import { isFounder } from "@/lib/roles";

export type ProfileDefaults = {
  id?: string;
  name?: string;
  phone?: string;
  birthday?: string;
  avatarUrl?: string;
  avatarPublicId?: string;
  joinedSince?: string;
  tiktok?: string;
  instagram?: string;
  facebook?: string;
  x?: string;
};

/** Shared by sign-up, first-login onboarding and profile edit. */
export default function ProfileFields({
  defaults = {},
  onUploadingChange,
}: {
  defaults?: ProfileDefaults;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const [avatar, setAvatar] = useState(
    defaults.avatarUrl ? { url: defaults.avatarUrl, publicId: defaults.avatarPublicId ?? "" } : null,
  );

  return (
    <div className="space-y-4">
      <AvatarPicker
        value={avatar}
        onChange={(img) => setAvatar({ url: img.url, publicId: img.publicId })}
        onUploadingChange={onUploadingChange}
      />
      <input type="hidden" name="avatarUrl" value={avatar?.url ?? ""} />
      <input type="hidden" name="avatarPublicId" value={avatar?.publicId ?? ""} />

      <Field label="Tên" name="name" required maxLength={60} defaultValue={defaults.name} autoComplete="name" />
      <div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Số điện thoại"
            name="phone"
            required
            type="tel"
            inputMode="tel"
            defaultValue={defaults.phone}
            autoComplete="tel"
          />
          <BirthdayField defaultValue={defaults.birthday} />
        </div>
        {/* Shared hint below the row so both inputs stay the same height. */}
        <p className="mt-1 text-xs text-dim">
          Số điện thoại dùng để đăng nhập · <span className="font-semibold text-danger">Năm sinh có thể bỏ trống</span>
        </p>
      </div>

      {defaults.id && isFounder(defaults.id) ? (
        <div>
          <span className="mb-1 block text-sm font-medium text-ink/85">Ride or Die</span>
          <p className="rounded-xl border border-line bg-raised px-3.5 py-3 font-semibold text-gold">Người sáng lập</p>
        </div>
      ) : (
        <MonthYearField
          label="Tham gia Ride or Die từ"
          name="joinedSince"
          defaultValue={defaults.joinedSince}
          hint="Không bắt buộc"
        />
      )}

      <div className="space-y-4">
        <SectionTitle
          description={
            <>
              <span className="font-semibold text-ink/85">Không bắt buộc.</span> Có thể để trống và bổ sung sau trong
              Hồ sơ.
            </>
          }
        >
          Mạng xã hội
        </SectionTitle>
        <Field label="TikTok" name="tiktok" placeholder="@username hoặc link" defaultValue={defaults.tiktok} />
        <Field label="Instagram" name="instagram" placeholder="@username hoặc link" defaultValue={defaults.instagram} />
        <Field label="Facebook" name="facebook" placeholder="Link trang cá nhân" defaultValue={defaults.facebook} />
        <Field label="X" name="x" placeholder="@username hoặc link" defaultValue={defaults.x} />
      </div>
    </div>
  );
}
