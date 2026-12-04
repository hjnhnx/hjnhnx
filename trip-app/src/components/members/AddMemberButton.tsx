"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { addMember, type Credentials } from "@/app/actions/members";
import Sheet from "@/components/Sheet";
import { Alert, Button, Field } from "@/components/ui";
import CredentialsSheet from "./CredentialsSheet";

export default function AddMemberButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Credentials | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    start(async () => {
      const res = await addMember({ name: String(form.get("name")), phone: String(form.get("phone")) });
      if ("error" in res) return setError(res.error);
      setError(null);
      setOpen(false);
      setCreated(res.credentials);
      router.refresh();
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full bg-ember px-3.5 py-1.5 text-sm font-semibold text-white active:bg-ember-deep"
      >
        + Thêm
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Thêm thành viên" locked={pending}>
        <p className="mt-1 text-center text-sm text-dim">
          Chỉ cần tên và số điện thoại. Mật khẩu sẽ được tạo tự động.
        </p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Tên" name="name" required maxLength={60} autoComplete="off" />
          <Field label="Số điện thoại" name="phone" required type="tel" inputMode="tel" autoComplete="off" />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Đang tạo…" : "Tạo tài khoản"}
          </Button>
        </form>
      </Sheet>

      <CredentialsSheet title="Đã tạo tài khoản" credentials={created} onClose={() => setCreated(null)} />
    </>
  );
}
