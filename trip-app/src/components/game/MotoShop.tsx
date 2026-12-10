"use client";

import { BK, SHOP, SHOP_ITEMS, type MotoWallet, type ShopItem } from "@/lib/moto-shop";

/**
 * Bốc Đầu's shop: items bought with bá khí, and which of them to take on the next runs
 * (one of each is used up per run).
 */
export default function MotoShop({
  wallet,
  gearOn,
  onToggle,
  onBuy,
}: {
  wallet: MotoWallet;
  gearOn: ShopItem[];
  onToggle: (it: ShopItem) => void;
  onBuy: (it: ShopItem) => void;
}) {
  return (
    <section className="space-y-2 rounded-2xl bg-surface p-3 ring-1 ring-line">
      <div className="flex items-baseline">
        <p className="flex-1 font-semibold">🛒 Cửa hàng bá khí</p>
        <p className="text-sm font-bold text-violet-300">
          {BK} {wallet.coins.toLocaleString("vi-VN")}
        </p>
      </div>
      <p className="text-xs text-dim">Món vừa mua tự bật “Mang theo”: mỗi ván tốn 1 cái. Tắt đi nếu muốn để dành.</p>
      <ul className="space-y-2">
        {SHOP_ITEMS.map((it) => {
          const spec = SHOP[it];
          const have = wallet.items[it];
          const on = gearOn.includes(it) && have > 0;
          return (
            <li key={it} className="flex items-center gap-2 rounded-xl bg-white/5 p-2">
              <span className="text-2xl">{spec.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {spec.name} <span className="font-normal text-dim">· có {have}</span>
                </p>
                <p className="text-xs leading-snug text-ink/75">{spec.desc}</p>
              </div>
              <div className="flex shrink-0 flex-col items-stretch gap-1">
                <button
                  type="button"
                  onClick={() => onBuy(it)}
                  disabled={wallet.coins < spec.price}
                  className="rounded-full bg-violet-500/20 px-2.5 py-1 text-xs font-bold text-violet-200 ring-1 ring-violet-400/50 disabled:opacity-40"
                >
                  Mua {spec.price} {BK}
                </button>
                <button
                  type="button"
                  onClick={() => onToggle(it)}
                  disabled={have === 0}
                  aria-pressed={on}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 disabled:opacity-40 ${
                    on ? "bg-ember text-white ring-ember" : "text-dim ring-line"
                  }`}
                >
                  {on ? "✓ Mang theo" : "Mang theo"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
