/** Normalize Vietnamese phone input: strip spaces/dots, +84/84 → 0. */
export function normalizePhone(input: string): string {
  let p = input.replace(/[\s.\-()]/g, "");
  if (p.startsWith("+84")) p = "0" + p.slice(3);
  else if (p.startsWith("84") && p.length === 11) p = "0" + p.slice(2);
  return p;
}

export function isValidPhone(p: string) {
  return /^0\d{9}$/.test(p);
}

/**
 * A guest's phone: the phone column, or (older guests, typed as "Linh 0912 345 678")
 * the first valid number found in the name.
 */
export function guestPhone(g: { phone: string; name: string }) {
  if (isValidPhone(g.phone)) return g.phone;
  const digits = g.name.replace(/[\s.\-()]/g, "").match(/(?:\+84|84|0)\d{9}/);
  const p = digits ? normalizePhone(digits[0]) : "";
  return isValidPhone(p) ? p : "";
}
