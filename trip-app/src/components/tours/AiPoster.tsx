"use client";

import { Alfa_Slab_One, Anton } from "next/font/google";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { drawTourPoster, setTourCover } from "@/app/actions/tours";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import type { PromptBike, PromptTour } from "@/lib/tour-prompts";
import { uploadImage } from "@/lib/upload-client";

const PW = 1080; // the poster: 4:5
const PH = 1350;

/** Lines of `text` no wider than `max` (by words). */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// biker lettering, both with clear Vietnamese marks (a hook above that doesn't read as a grave: not so in Black Ops One):
// a club patch's slab for the name, a tall narrow one for the rest
const stencil = Alfa_Slab_One({ weight: "400", subsets: ["latin", "vietnamese"] });
const narrow = Anton({ weight: "400", subsets: ["latin", "vietnamese"] });
const FONTS = [stencil, narrow];

/** The tour's name in brushed chrome with a black edge, an orange glow and scuffs (drawn apart, then laid on). */
function chromeTitle(lines: string[], size: number, family: string) {
  const c = document.createElement("canvas");
  c.width = PW;
  // room above for stacked marks (Ể, Ỗ) and between lines for the dot below (Ộ) not to hide under the next line
  const LINE = size * 1.28;
  c.height = Math.ceil(size * 1.3 + (lines.length - 1) * LINE + size * 0.45);
  const ctx = c.getContext("2d")!;
  ctx.font = `${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  lines.forEach((l, i) => {
    const y = size * 1.3 + i * LINE;
    ctx.shadowColor = "rgba(249,115,22,0.8)";
    ctx.shadowBlur = 24;
    ctx.lineWidth = size * 0.16;
    ctx.strokeStyle = "#0a0a0a";
    ctx.strokeText(l, PW / 2, y);
    ctx.shadowBlur = 0;
    const g = ctx.createLinearGradient(0, y - size, 0, y + size * 0.1);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, "#cbd5e1");
    g.addColorStop(0.5, "#64748b");
    g.addColorStop(0.62, "#e2e8f0");
    g.addColorStop(1, "#94a3b8");
    ctx.fillStyle = g;
    ctx.fillText(l, PW / 2, y);
  });
  // scuffs: little bits worn off, like old paint on a tank
  ctx.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 260; k++) {
    ctx.globalAlpha = 0.25 + Math.random() * 0.6;
    ctx.beginPath();
    ctx.arc(Math.random() * PW, Math.random() * c.height, Math.random() * 2.6 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/** A dark plate with rivets at its ends, the words on it. */
function plate(ctx: CanvasRenderingContext2D, text: string, y: number, family: string) {
  ctx.font = `32px ${family}`;
  const w = ctx.measureText(text).width + 90;
  const x = (PW - w) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "rgba(17,12,10,0.85)";
  ctx.beginPath();
  // (roundRect: not on an older Android browser, e.g. the one inside Zalo: square corners there)
  if (ctx.roundRect) ctx.roundRect(x, y - 37, w, 53, 8);
  else ctx.rect(x, y - 37, w, 53);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#a16207";
  ctx.stroke();
  for (const rx of [x + 18, x + w - 18]) {
    const g = ctx.createRadialGradient(rx - 2, y - 13, 1, rx, y - 11, 7);
    g.addColorStop(0, "#fef3c7");
    g.addColorStop(1, "#78716c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, y - 11, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fcd34d";
  ctx.fillText(text, PW / 2, y);
}

/** `text` in at most 2 lines no wider than `max`, the 2 as even as can be (no word left alone below); null: it doesn't fit. */
function balanced(ctx: CanvasRenderingContext2D, text: string, max: number): string[] | null {
  if (ctx.measureText(text).width <= max) return [text];
  const words = text.split(" ");
  let best: string[] | null = null;
  let widest = Infinity;
  for (let k = 1; k < words.length; k++) {
    const pair = [words.slice(0, k).join(" "), words.slice(k).join(" ")];
    const w = Math.max(...pair.map((l) => ctx.measureText(l).width));
    if (w <= max && w < widest) [best, widest] = [pair, w];
  }
  return best;
}

/** Items (the bikes) in lines no wider than `max`, never cutting one in two. */
function wrapItems(ctx: CanvasRenderingContext2D, items: string[], sep: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const it of items) {
    const next = line ? `${line}${sep}${it}` : it;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = it;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * A picture loaded (by its load event: `decode()` turns some down on Android Chrome, a big data: URL among them),
 * or null if it can't be.
 */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

/** A data: URL as a blob: URL (light for the phone to decode), or the URL as it was. */
async function asBlobUrl(src: string) {
  if (!src.startsWith("data:")) return src;
  try {
    return URL.createObjectURL(await (await fetch(src)).blob());
  } catch {
    return src;
  }
}

/** The AI's picture, filling the poster, with the tour's words and the riders' names lettered biker-style over it. */
async function compose(src: string, t: PromptTour, bikes: PromptBike[]): Promise<HTMLCanvasElement> {
  const pic = await asBlobUrl(src);
  const [img, logo] = await Promise.all([loadImage(pic), loadImage("/logo.jpg")]);
  if (pic !== src) URL.revokeObjectURL(pic);
  if (!img) throw new Error("không đọc được ảnh AI trả về");
  // the fonts must be in before the canvas uses them (with the Vietnamese marks); if one won't come, a plain one does
  await Promise.all(FONTS.map((f) => document.fonts.load(`40px ${f.style.fontFamily}`, "RIDE ỆẠỖ").catch(() => [])));
  const [S, N] = [stencil, narrow].map((f) => f.style.fontFamily);
  const c = document.createElement("canvas");
  c.width = PW;
  c.height = PH;
  const ctx = c.getContext("2d")!;
  // the picture (square) across the top, fading into a dark band at the bottom where the riders' names go:
  // the words never cover the riders, who ride in the middle of the picture
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, PW, PH);
  const ih = (img.height * PW) / img.width;
  ctx.drawImage(img, 0, 0, PW, ih);
  const top = ctx.createLinearGradient(0, 0, 0, 420);
  top.addColorStop(0, "rgba(0,0,0,0.85)");
  top.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, PW, 420);
  const fade = ctx.createLinearGradient(0, ih - 300, 0, ih);
  fade.addColorStop(0, "rgba(10,10,10,0)");
  fade.addColorStop(1, "rgba(10,10,10,1)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, ih - 300, PW, 300);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";

  // top: the club's logo (a patch already: "Ride or Die"), round, ringed in orange, glowing like fire
  const LR = 88;
  const LX = PW / 2;
  const LY = 30 + LR;
  ctx.save();
  ctx.shadowColor = "rgba(249,115,22,0.9)";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "#0a0a0a";
  ctx.beginPath();
  ctx.arc(LX, LY, LR + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(LX, LY, LR, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, LX - LR, LY - LR, LR * 2, LR * 2);
    ctx.restore();
  }
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#f97316";
  ctx.beginPath();
  ctx.arc(LX, LY, LR + 4, 0, Math.PI * 2);
  ctx.stroke();

  // the tour's name: as big as fits, up to 2 lines
  let size = 84;
  let title: string[] = [];
  for (; size >= 48; size -= 4) {
    ctx.font = `${size}px ${S}`;
    const fit = balanced(ctx, t.name.toUpperCase(), PW - 90);
    title = fit ?? wrap(ctx, t.name.toUpperCase(), PW - 90);
    if (fit) break;
  }
  const name = chromeTitle(title, size, S);
  const nameY = LY + LR + 6;
  ctx.drawImage(name, 0, nameY);
  const y = nameY + name.height + 30;
  const info = [t.dates, t.location].filter(Boolean).join("  ✦  ");
  if (info) plate(ctx, info.toUpperCase(), y, N);

  // bottom: the riders (lead first, names as written in the app) on a lower rocker's worth of space, the hashtag, the motto
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 10;
  let by = PH - 48;
  ctx.font = `24px ${N}`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText("RIDE OR DIE — KHÔNG AI BỊ BỎ LẠI PHÍA SAU", PW / 2, by);
  if (t.tag) {
    by -= 44;
    ctx.font = `32px ${S}`;
    ctx.fillStyle = "#f97316";
    ctx.fillText(`#${t.tag.toUpperCase()}`, PW / 2, by);
  }
  ctx.font = `30px ${N}`;
  const names = bikes.map((b, i) => `${i === 0 ? "🚩 " : ""}${b.pillion ? `${b.rider} & ${b.pillion}` : b.rider}`);
  const lines = wrapItems(ctx, names, "  ✦  ", PW - 110);
  const shown = lines.slice(0, 4);
  if (lines.length > 4) shown[3] = `${shown[3]} …`;
  by -= 50;
  ctx.fillStyle = "#fff";
  for (let i = shown.length - 1; i >= 0; i--) {
    ctx.fillText(shown[i], PW / 2, by);
    by -= 40;
  }
  if (bikes.length) {
    const people = bikes.reduce((n, b) => n + (b.pillion ? 2 : 1), 0);
    ctx.shadowBlur = 0;
    plate(ctx, `ĐỘI HÌNH · ${bikes.length} XE · ${people} NGƯỜI`, by - 6, N);
  }
  return c;
}

/** Admin: a poster drawn by the image AI (free), the words written over it by the app; download it or make it the cover. */
export default function AiPoster({ tourId, tour, bikes }: { tourId: string; tour: PromptTour; bikes: PromptBike[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"" | "draw" | "cover">("");
  const [poster, setPoster] = useState<HTMLCanvasElement | null>(null);
  const [url, setUrl] = useState("");
  const fileRef = useRef<File | null>(null); // the poster as a file, made ahead (iOS shares only straight from the tap)
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const draw = async () => {
    setOpen(true);
    setBusy("draw");
    setMsg(null);
    const r = await drawTourPoster(tourId).catch((e: unknown) => ({
      error: `Mất kết nối, thử lại nhé (${e instanceof Error ? e.message.slice(0, 80) : "?"})`,
    }));
    if ("error" in r) {
      setMsg({ kind: "error", text: r.error });
      setBusy("");
      return;
    }
    try {
      const c = await compose(r.image, tour, bikes);
      setPoster(c);
      setUrl(c.toDataURL("image/jpeg", 0.9));
      fileRef.current = null;
      c.toBlob(
        (b) => b && (fileRef.current = new File([b], `poster-${tour.tag || "tour"}.jpg`, { type: "image/jpeg" })),
        "image/jpeg",
        0.9,
      );
    } catch (e) {
      // (what went wrong, said: to tell a phone's trouble from the AI's)
      console.error("AiPoster compose", e);
      setMsg({ kind: "error", text: `Không ghép được chữ lên ảnh (${e instanceof Error ? e.message || e.name : String(e)})` });
    }
    setBusy("");
  };

  const toBlob = () => new Promise<Blob>((ok, no) => poster?.toBlob((b) => (b ? ok(b) : no(new Error())), "image/jpeg", 0.9));

  /**
   * The poster onto the phone: the system's share sheet with the picture (on iPhone, "Lưu hình ảnh" puts it in
   * Photos: Safari and the home-screen app don't download links); elsewhere a plain download.
   */
  const save = async () => {
    if (!poster) return;
    const name = `poster-${tour.tag || "tour"}.jpg`;
    try {
      const file = fileRef.current ?? new File([await toBlob()], name, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: tour.name });
        return;
      }
      const href = URL.createObjectURL(file);
      const a = Object.assign(document.createElement("a"), { href, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    } catch (e) {
      // (the share sheet closed without saving: nothing to say)
      if ((e as Error)?.name !== "AbortError") setMsg({ kind: "error", text: "Không lưu được, thử giữ tay lên ảnh rồi chọn Lưu ảnh" });
    }
  };

  const makeCover = async () => {
    if (!poster) return;
    setBusy("cover");
    setMsg(null);
    try {
      const up = await uploadImage(new File([await toBlob()], "poster.jpg", { type: "image/jpeg" }), "cover");
      const r = await setTourCover(tourId, up.url, up.publicId);
      if (r.error) setMsg({ kind: "error", text: r.error });
      else {
        setMsg({ kind: "success", text: "Đã đặt làm ảnh bìa tour!" });
        router.refresh();
      }
    } catch {
      setMsg({ kind: "error", text: "Tải ảnh lên không được, thử lại nhé" });
    }
    setBusy("");
  };

  return (
    <>
      <Button variant="secondary" className="w-full text-sm" onClick={draw}>
        🖼️ Vẽ poster bằng AI (Cloudflare)
      </Button>
      <Sheet open={open} onClose={() => busy !== "cover" && setOpen(false)} title="Poster vẽ bằng AI">
        <div className="space-y-3">
          {busy === "draw" ? (
            <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-xl bg-raised text-sm text-dim ring-1 ring-line">
              <span className="animate-spin text-3xl">🎨</span>
              AI đang vẽ, chờ vài giây…
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            url && <img src={url} alt={`Poster ${tour.name}`} className="w-full rounded-xl ring-1 ring-line" />
          )}
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={draw} disabled={!!busy}>
              🔁 Vẽ lại
            </Button>
            <Button variant="secondary" onClick={save} disabled={!poster || !!busy}>
              ⬇️ Lưu ảnh
            </Button>
          </div>
          <Button className="w-full" onClick={makeCover} disabled={!poster || !!busy}>
            {busy === "cover" ? "Đang tải lên…" : "🏷️ Đặt làm ảnh bìa tour"}
          </Button>
          <p className="text-xs text-dim">
            AI vẽ phần hình (không có tên ai được gửi đi); chữ do app tự viết nên luôn đúng chính tả. Không ưng thì bấm Vẽ lại. Trên iPhone:
            Lưu ảnh → chọn &quot;Lưu hình ảnh&quot; (hoặc giữ tay lên ảnh).
          </p>
        </div>
      </Sheet>
    </>
  );
}
