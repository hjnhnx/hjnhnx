"use client";

import { useState, type ComponentProps } from "react";

export default function PasswordField({ label, ...input }: { label: string } & ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink/85">
        {label}
        {input.required && <span className="text-danger"> *</span>}
      </span>
      <div className="relative">
        <input
          {...input}
          type={show ? "text" : "password"}
          className="w-full rounded-xl border border-line bg-surface py-3 pl-3.5 pr-16 text-base outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 px-3.5 text-sm font-medium text-dim"
        >
          {show ? "Ẩn" : "Hiện"}
        </button>
      </div>
    </label>
  );
}
