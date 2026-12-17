import "server-only";
import { listUsers, isTrue, type PublicUser, type UserRow } from "./db/users";
import { fitFormation, parseFormation } from "./formation";
import { formatDateRange, todayVN } from "./format";
import { guestPhone } from "./phone";
import { SOLO_GAMES, type SoloGameId } from "./solo-games";
import { tourStatus } from "./tour-status";
import { toursWithPeople, type TourWithPeople } from "./tour-view";

/** Save the page this many days before a tour starts (the night before, in practice). */
const DAYS_AHEAD = 2;

/** The games kept on the phone by sw.js, playable with no signal. */
const SOLO_LINKS = (Object.keys(SOLO_GAMES) as SoloGameId[])
  .map((id) => `<a class="btn ghost" href="${SOLO_GAMES[id].url}">${SOLO_GAMES[id].icon} ${SOLO_GAMES[id].name}</a>`)
  .join("");

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function addDays(day: string, n: number) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The tour to keep on the phone: the one on now, else the next one starting within DAYS_AHEAD days. */
export async function offlineTourFor(user: PublicUser) {
  const today = todayVN();
  const mine = (await toursWithPeople()).filter((t) => !t.tour.deletedAt && t.people.some((p) => p.id === user.id));
  return (
    mine.find((t) => tourStatus(t.tour, today) === "ongoing") ??
    mine
      .filter((t) => tourStatus(t.tour, today) === "upcoming" && t.tour.startDate <= addDays(today, DAYS_AHEAD))
      .sort((a, b) => a.tour.startDate.localeCompare(b.tour.startDate))[0] ??
    null
  );
}

/**
 * A self-contained page (inline CSS and a few lines of JS, nothing else to load) with what
 * matters when there is no signal: who is on the tour with call buttons, the formation,
 * emergency numbers, and an SMS carrying the phone's GPS position (GPS works offline).
 */
export async function offlineTourHtml(user: PublicUser): Promise<string | null> {
  const t = await offlineTourFor(user);
  return t && renderOfflineTour(user, t);
}

export async function renderOfflineTour(user: PublicUser, t: TourWithPeople) {
  const users = await listUsers();
  const byId = new Map<string, UserRow>(users.map((u) => [u.id, u]));
  const phoneOf = (id: string) => {
    const u = byId.get(id);
    return !u ? "" : u.role === "guest" ? guestPhone(u) : u.phone;
  };
  const nameOf = new Map(t.people.map((p) => [p.id, p.name]));
  const bikes = fitFormation(
    parseFormation(t.tour.formation),
    t.people.map((p) => p.id),
  );
  const hasFormation = parseFormation(t.tour.formation).length > 0;

  // The SMS goes to the lead and sweep riders, the group's "Dẫn đoàn" and admins (not to yourself).
  const smsIds = new Set<string>([
    ...(hasFormation && bikes.length ? [bikes[0].rider, bikes[bikes.length - 1].rider] : []),
    ...users.filter((u) => u.status === "active" && (u.role === "admin" || isTrue(u.leader))).map((u) => u.id),
  ]);
  smsIds.delete(user.id);
  const smsPhones = [...new Set([...smsIds].map(phoneOf).filter(Boolean))];

  const call = (id: string) => {
    const phone = phoneOf(id);
    return phone && id !== user.id ? `<a class="call" href="tel:${esc(phone)}">📞 Gọi</a>` : "";
  };
  const person = (id: string, extra = "") =>
    `<div class="row"><span class="name">${esc(nameOf.get(id) ?? "?")}${id === user.id ? " (bạn)" : ""}${extra}</span>${call(id)}</div>`;

  const formation = hasFormation
    ? bikes
        .map((b, i) => {
          const role = i === 0 ? "Dẫn đoàn" : i === bikes.length - 1 ? "Chốt đoàn" : `Xe ${i + 1}`;
          return `<div class="bike"><p class="role">${role}</p>${person(b.rider)}${b.pillion ? person(b.pillion, ' <span class="dim">· ôm</span>') : ""}</div>`;
        })
        .join("")
    : "";
  const people = t.people.map((p) => person(p.id, p.guest ? ' <span class="dim">· khách</span>' : "")).join("");
  const savedAt = new Date().toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
  const smsIntro = `🆘 ${user.name} (${t.tour.name}) cần hỗ trợ.`;

  return `<!DOCTYPE html>
<html lang="vi"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b0b0f"><title>${esc(t.tour.name)} · bản lưu</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0b0b0f;color:#f2efe9;font:15px/1.45 -apple-system,system-ui,sans-serif;padding:16px 16px calc(24px + env(safe-area-inset-bottom))}
.wrap{max-width:28rem;margin:0 auto}.off{background:#2a2410;color:#f5c451;border-radius:12px;padding:10px 12px;font-size:14px}
h1{font-size:22px;margin:16px 0 2px}.dim{color:#9a968f;font-weight:400}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#f5c451;margin:20px 0 8px}
.card{background:#15151b;border:1px solid #26262e;border-radius:16px;overflow:hidden}.row{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid #26262e}
.card>.row:first-child,.bike>.row:first-of-type{border-top:0}.name{flex:1;min-width:0}.call{color:#fff;background:#059669;border-radius:999px;padding:6px 12px;text-decoration:none;font-weight:600;font-size:14px;white-space:nowrap}
.bike{border-top:1px solid #26262e}.bike:first-child{border-top:0}.role{margin:0;padding:8px 12px 0;font-size:12px;color:#f5c451;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.btn{display:block;text-align:center;border-radius:12px;padding:12px 6px;font-weight:700;text-decoration:none;color:#fff;border:0;font-size:15px;width:100%}
.red{background:#e5484d}.ghost{background:#15151b;border:1px solid #26262e;color:#f2efe9}.sos{margin-top:8px}#loc{font-size:13px;color:#9a968f;margin:6px 0 0}
.desc{white-space:pre-wrap;padding:12px}
</style></head><body><div class="wrap">
<p class="off">📴 Đang không có mạng. Đây là bản lưu lúc ${esc(savedAt)}: gọi điện và SMS vẫn dùng được.</p>
<h1>🏍 ${esc(t.tour.name)}</h1>
<p class="dim">${esc(formatDateRange(t.tour.startDate, t.tour.endDate || t.tour.startDate))}${t.tour.location ? ` · 📍 ${esc(t.tour.location)}` : ""}</p>

<h2>🆘 Khẩn cấp</h2>
<div class="grid"><a class="btn red" href="tel:115">🚑 115</a><a class="btn ghost" href="tel:113">🚓 113</a><a class="btn ghost" href="tel:114">🚒 114</a></div>
${smsPhones.length ? `<a id="sms" class="btn red sos" href="sms:${esc(smsPhones.join(","))}?&body=${encodeURIComponent(smsIntro)}">✉️ Gửi SMS kèm vị trí cho dẫn đoàn, admin</a><p id="loc">📍 Đang lấy vị trí GPS…</p>` : ""}

${formation ? `<h2>🏍 Đội hình</h2><div class="card">${formation}</div>` : ""}
<h2>👥 Người đi (${t.people.length})</h2><div class="card">${people}</div>
${t.tour.description ? `<h2>📝 Thông tin tour</h2><div class="card desc">${esc(t.tour.description)}</div>` : ""}
<p style="margin-top:20px"><button class="btn ghost" onclick="location.reload()">↻ Có mạng lại thì bấm để mở app</button></p>
<h2>🎮 Game chơi offline</h2><p class="dim">Không cần mạng; kỷ lục và bá khí chỉ lưu trên máy này.</p>
<div class="grid" style="grid-template-columns:repeat(2,1fr)">${SOLO_LINKS}</div>
</div>
<script>
(function(){var a=document.getElementById("sms"),l=document.getElementById("loc");if(!a)return;
var base=a.getAttribute("href");
if(!navigator.geolocation){l.textContent="Máy không lấy được vị trí, SMS sẽ không kèm vị trí.";return}
navigator.geolocation.getCurrentPosition(function(p){var la=p.coords.latitude.toFixed(6),ln=p.coords.longitude.toFixed(6);
a.setAttribute("href",base+encodeURIComponent(" Vị trí: https://www.google.com/maps?q="+la+","+ln));
l.textContent="📍 Đã có vị trí (sai số khoảng "+Math.round(p.coords.accuracy)+"m), SMS sẽ kèm vị trí.";},
function(){l.textContent="⚠️ Chưa lấy được vị trí GPS, SMS sẽ không kèm vị trí. Ra chỗ thoáng rồi tải lại trang.";},
{enableHighAccuracy:true,timeout:20000,maximumAge:60000});})();
</script></body></html>`;
}
