"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState, type ReactNode } from "react";
import type * as THREE from "three";
import { saveLook } from "@/app/actions/city";
import { HAIRS, LOOK_COST, PANTS, SHIRTS, SKINS, START_LOOK, type CityLook, type Gender } from "@/lib/city/look";
import { BK } from "@/lib/moto-shop";
import { Person, type Look, type Motion } from "./parts";

// The first visit's dressing room: a man or a woman, the hair, the top and what's below, their colours; the figure
// turning slowly on the left. Kept in the account (opened again from the name at the top).

/** What the town draws for a look. */
export function lookOf(l: CityLook): Look {
  return {
    body: l.g === "f" ? "female" : "male",
    top: l.top,
    bottom: l.bottom,
    hairdo: l.hairdo,
    shirt: l.shirt,
    pants: l.pants,
    hair: l.hair,
    skin: l.skin,
  };
}

/** A guest: a blank figure, all white, no hair, no clothes to speak of, neither a man nor a woman. */
export const GUEST_LOOK: Look = { shirt: "#eef0f2", pants: "#eef0f2", skin: "#eef0f2", hairdo: "none" };

function Turning({ look }: { look: Look }) {
  const g = useRef<THREE.Group>(null);
  const motion = useRef<Motion>({ speed: 0 });
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.6;
  });
  return (
    <group ref={g} position={[0, -1.05, 0]}>
      <Person look={look} motion={motion} />
    </group>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold text-white/60">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Pick({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 active:scale-95 ${on ? "bg-ember ring-white/70" : "bg-white/10 ring-white/20"}`}
    >
      {children}
    </button>
  );
}

function Swatches({ list, value, set, label }: { list: string[]; value: string; set: (c: string) => void; label: string }) {
  return (
    <Row label={label}>
      {list.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`${label} ${c}`}
          aria-pressed={c === value}
          onClick={() => set(c)}
          className={`h-6 w-6 rounded-full ring-2 active:scale-90 ${c === value ? "ring-white" : "ring-white/15"}`}
          style={{ background: c }}
        />
      ))}
    </Row>
  );
}

export function CharacterCreator({
  initial,
  done,
  cancel,
}: {
  /** what they wear now (null: the first visit) */
  initial: CityLook | null;
  done: (l: CityLook) => void;
  /** (only when changing: the first visit must pick) */
  cancel?: () => void;
}) {
  const [l, setL] = useState<CityLook>(initial ?? START_LOOK.f);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (p: Partial<CityLook>) => setL((v) => ({ ...v, ...p }));
  // a man: long sleeves, trousers, short hair (his colours carry over)
  const gender = (g: Gender) =>
    setL((v) => (g === v.g ? v : { ...START_LOOK[g], shirt: v.shirt, pants: v.pants, hair: v.hair, skin: v.skin }));
  const save = async () => {
    setBusy(true);
    setError("");
    const r = await saveLook(l).catch(() => ({ error: "Không lưu được, thử lại nhé" }));
    setBusy(false);
    if ("error" in r) setError(r.error);
    else done(l);
  };
  const she = l.g === "f";
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex bg-gradient-to-br from-zinc-950 via-indigo-950 to-black">
      <div className="relative w-[42%] shrink-0">
        <Canvas camera={{ position: [0, 0.05, 4.6], fov: 36 }} dpr={[1, 2]}>
          <ambientLight intensity={1.2} />
          <directionalLight position={[2, 4, 3]} intensity={1.6} />
          <Turning look={lookOf(l)} />
        </Canvas>
        <div className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto h-3 w-28 rounded-full bg-black/50 blur-sm" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 overflow-y-auto py-4 pr-[max(1rem,env(safe-area-inset-right))] pl-2">
        <p className="text-lg font-black text-gold">{initial ? "Đổi trang phục" : "Chọn nhân vật"}</p>
        {initial && (
          <p className="-mt-2 text-[11px] text-white/60">
            Mỗi lần đổi tốn {LOOK_COST} {BK} bá khí.
          </p>
        )}
        <Row label="Giới tính">
          <Pick on={l.g === "m"} onClick={() => gender("m")}>
            👨 Nam
          </Pick>
          <Pick on={she} onClick={() => gender("f")}>
            👩 Nữ
          </Pick>
        </Row>
        {she && (
          <Row label="Kiểu tóc">
            <Pick on={l.hairdo === "long"} onClick={() => set({ hairdo: "long" })}>
              Tóc dài
            </Pick>
            <Pick on={l.hairdo === "braids"} onClick={() => set({ hairdo: "braids" })}>
              Tóc 2 bím
            </Pick>
          </Row>
        )}
        <Swatches label="Màu tóc" list={HAIRS} value={l.hair} set={(hair) => set({ hair })} />
        <Swatches label="Màu da" list={SKINS} value={l.skin} set={(skin) => set({ skin })} />
        {she && (
          <Row label="Áo">
            <Pick on={l.top === "long"} onClick={() => set({ top: "long" })}>
              Áo dài tay
            </Pick>
            <Pick on={l.top === "crop"} onClick={() => set({ top: "crop" })}>
              Croptop
            </Pick>
          </Row>
        )}
        <Swatches label="Màu áo" list={SHIRTS} value={l.shirt} set={(shirt) => set({ shirt })} />
        {she && (
          <Row label="Quần / váy">
            <Pick on={l.bottom === "trousers"} onClick={() => set({ bottom: "trousers" })}>
              Quần dài
            </Pick>
            <Pick on={l.bottom === "skirt"} onClick={() => set({ bottom: "skirt" })}>
              Váy dài
            </Pick>
            <Pick on={l.bottom === "miniskirt"} onClick={() => set({ bottom: "miniskirt" })}>
              Chân váy ngắn
            </Pick>
          </Row>
        )}
        <Swatches
          label={she && l.bottom !== "trousers" ? "Màu váy" : "Màu quần"}
          list={PANTS}
          value={l.pants}
          set={(pants) => set({ pants })}
        />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="mt-1 flex gap-2">
          {cancel && (
            <button
              type="button"
              onClick={cancel}
              className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/20"
            >
              Huỷ
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="flex-1 rounded-full bg-ember px-4 py-2 text-sm font-bold shadow-lg shadow-black/40 active:scale-95 disabled:opacity-60"
          >
            {busy ? "Đang lưu…" : initial ? `Lưu · ${LOOK_COST} ${BK}` : "Vào thành phố"}
          </button>
        </div>
      </div>
    </div>
  );
}
