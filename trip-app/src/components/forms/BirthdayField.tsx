"use client";

import { useState } from "react";
import { birthdayToText, maskBirthday } from "@/lib/birthday";
import { Field } from "@/components/ui";

/**
 * Text input for "dd/mm" or "dd/mm/yyyy". Numeric keypad on phones (which has no "/"),
 * so slashes are inserted automatically as digits are typed. The server parses it.
 */
export default function BirthdayField({ defaultValue = "" }: { defaultValue?: string }) {
  const [text, setText] = useState(birthdayToText(defaultValue));
  return (
    <Field
      label="Ngày sinh"
      name="birthday"
      required
      inputMode="numeric"
      autoComplete="bday"
      placeholder="dd/mm/yyyy"
      maxLength={10}
      value={text}
      onChange={(e) => {
        const typed = e.target.value;
        // Allow deleting a slash: if the user removed one, don't re-add it immediately.
        const removedSlash = typed.length < text.length && text.endsWith("/");
        setText(removedSlash ? typed : maskBirthday(typed));
      }}
    />
  );
}
