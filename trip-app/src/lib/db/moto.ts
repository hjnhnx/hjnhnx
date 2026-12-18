import "server-only";
import { parseWallet, type MotoWallet } from "@/lib/moto-shop";
import { updateRowWith } from "./sheets";
import { findUserById } from "./users";

// Bốc Đầu's wallet lives in the user's row (Users.moto, JSON): bá khí, shop items, the Exciter,
// `t`, when bá khí was last banked or spent (what a run may bank is capped by the time since), and
// `rv`, the revives in the current run (each costs more), `pk`, whether that run is under the devil's pact (dearer),
// `td`, the Thủ Đèo bosses whose first fall already paid bá khí.

type Stored = MotoWallet & { t?: number; rv?: number; pk?: boolean; td?: string[] };

const read = (raw: string | undefined): Stored => {
  const w: Stored = parseWallet(raw);
  try {
    const v = JSON.parse(raw || "{}");
    const t = Number(v.t);
    if (Number.isFinite(t)) w.t = t;
    const rv = Number(v.rv);
    if (Number.isInteger(rv) && rv > 0) w.rv = rv;
    if (v.pk === true) w.pk = true;
    // Thủ Đèo's bosses already rewarded
    if (Array.isArray(v.td)) w.td = v.td.filter((b: unknown): b is string => typeof b === "string");
  } catch {
    /* none */
  }
  return w;
};
const publicOf = ({ coins, items, exciter, exciterUntil, dibo, gs1250, day }: Stored): MotoWallet => ({
  coins,
  items,
  exciter,
  exciterUntil,
  dibo,
  gs1250,
  day,
});

/** My wallet, as of the shared snapshot. */
export async function motoWalletOf(userId: string): Promise<MotoWallet> {
  const u = await findUserById(userId);
  return publicOf(read(u?.moto));
}

/**
 * Change my wallet against the live sheet: `change` gets it as stored (with `t`, ms) and returns
 * the new one, or an error message (nothing is written then).
 */
export async function changeMotoWallet(
  userId: string,
  change: (w: Stored, now: number) => Stored | string,
): Promise<MotoWallet | { error: string }> {
  const u = await findUserById(userId);
  if (!u) return { error: "Không tìm thấy tài khoản" };
  let out: Stored | string = "";
  await updateRowWith("Users", u, (live) => {
    out = change(read(live.moto), Date.now());
    return typeof out === "string" ? {} : { moto: JSON.stringify(out) };
  });
  return typeof out === "string" ? { error: out || "Không lưu được" } : publicOf(out);
}
