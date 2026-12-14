/**
 * Expense splitting. Amounts are integer VND. Pure functions, unit-testable without the sheet.
 *
 * Settlement is per payer, with no netting across people: everyone pays each payer their
 * own share of what that payer spent. No rounding: shares add up exactly to the amount.
 */

export type SplitExpense = { amount: number; paidBy: string; participants: string[] /* [] = everyone */ };

/** Split an amount into n integer parts; the remainder goes 1đ each to the first people. */
export function splitAmount(amount: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(amount / n);
  const rest = amount - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rest ? 1 : 0));
}

/** Share per person of one expense, for "about X/person" hints. */
export function perPerson(amount: number, n: number) {
  return n > 0 ? Math.round(amount / n) : 0;
}

/**
 * payer → (debtor → amount owed to that payer), over many expenses.
 * The payer's own share is not a debt. Payers and debtors keep first-seen order.
 */
export function debtsByPayer(people: string[], expenses: SplitExpense[]) {
  const out = new Map<string, Map<string, number>>();
  for (const e of expenses) {
    const parts = e.participants.length ? e.participants : people;
    if (e.amount <= 0 || parts.length === 0) continue;
    let debts = out.get(e.paidBy);
    if (!debts) out.set(e.paidBy, (debts = new Map()));
    splitAmount(e.amount, parts.length).forEach((share, i) => {
      const id = parts[i];
      if (id !== e.paidBy && share > 0) debts.set(id, (debts.get(id) ?? 0) + share);
    });
  }
  return out;
}

/**
 * The debts as transfers, two people's back-and-forth netted into one (A owes B 300, B owes A 100: A sends B 200;
 * even: nothing). Only pair by pair: no one is routed through a third person. First-seen order kept.
 */
export function netPairs(debts: Map<string, Map<string, number>>) {
  const owe = (from: string, to: string) => debts.get(to)?.get(from) ?? 0;
  const out: { from: string; to: string; amount: number }[] = [];
  const done = new Set<string>();
  for (const [to, owed] of debts)
    for (const from of owed.keys()) {
      const pair = [from, to].sort().join("|");
      if (done.has(pair)) continue;
      done.add(pair);
      const net = owe(from, to) - owe(to, from);
      if (net > 0) out.push({ from, to, amount: net });
      else if (net < 0) out.push({ from: to, to: from, amount: -net });
    }
  return out;
}
