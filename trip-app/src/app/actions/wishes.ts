"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { addWish, openWishes, withdrawWish } from "@/lib/db/wishes";
import { NEGATIVE_HINT, negativeAnswer, placeKey } from "@/lib/wish-match";
import { notify } from "@/lib/push";

type Result = { error: string } | { ok: true };

/** "Cuối tuần này cậu muốn đi đâu?": answer with a place, or agree with someone's (same place = same group). */
export async function wantToGo(place: string): Promise<Result> {
  const user = await requireUser();
  const name = place.trim().replace(/\s+/g, " ");
  const key = placeKey(name);
  if (key.length < 2) return { error: "Vui lòng nhập tên địa điểm" };
  if (name.length > 60) return { error: "Tên địa điểm tối đa 60 ký tự" };
  if (negativeAnswer(name)) return { error: NEGATIVE_HINT };
  const open = await openWishes();
  if (open.some((w) => w.placeKey === key && w.userId === user.id)) return { ok: true };
  // Joining an existing group keeps its spelling.
  const existing = open.find((w) => w.placeKey === key);
  await addWish(existing?.place ?? name, key, user.id);
  const others = [...new Set(open.filter((w) => w.placeKey === key).map((w) => w.userId))];
  if (others.length) {
    notify(others, {
      title: `🗺️ ${user.name} cũng muốn đi ${existing!.place}`,
      body: `Cuối tuần này đã có ${others.length + 1} người muốn đi ${existing!.place}.`,
      url: "/",
      tag: `wish-${key}`.slice(0, 32),
    });
  }
  revalidatePath("/");
  return { ok: true };
}

/** Take back "muốn đi" for a place. */
export async function notGoing(key: string): Promise<Result> {
  const user = await requireUser();
  for (const w of (await openWishes()).filter((x) => x.placeKey === key && x.userId === user.id)) await withdrawWish(w);
  revalidatePath("/");
  return { ok: true };
}
