import { timingSafeEqual } from "node:crypto";
import { backupConfigured, runBackup } from "@/lib/backup";
import { birthdayMonthDay } from "@/lib/birthday";
import { SUPER_ADMIN_IDS } from "@/lib/roles";
import { listUsers } from "@/lib/db/users";
import { todayVN } from "@/lib/format";
import { sendPush } from "@/lib/push";
import { toursWithPeople } from "@/lib/tour-view";
import { thisWeekend, weekendIsFree, wishGroups } from "@/lib/weekend";

/*
 * Once a day (vercel.json, 01:00 UTC = 08:00 Vietnam; Hobby plan runs it within that hour):
 *  - birthdays today: wish the person, tell everyone else;
 *  - Thursday, no tour this weekend: ask everyone where they want to go;
 *  - back up the database sheet (keeps the 3 newest); on failure, tell the owners.
 * Vercel calls it with "Authorization: Bearer $CRON_SECRET".
 */

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const today = todayVN();
  const [y, m, d] = today.split("-").map(Number);
  const done: string[] = [];

  // Backup first: it does not depend on anything else here.
  if (backupConfigured()) {
    try {
      const b = await runBackup();
      done.push(`backup:${b.stamp}`);
    } catch (e) {
      console.error("[backup] failed:", (e as Error).message);
      done.push("backup:failed");
      await sendPush([...SUPER_ADMIN_IDS], {
        title: "⚠️ Sao lưu dữ liệu thất bại",
        body: `Lỗi: ${(e as Error).message.slice(0, 120)}. Vào tab Duyệt bấm “Sao lưu ngay” để thử lại.`,
        url: "/admin",
        tag: "backup-failed",
      }).catch(() => 0);
    }
  }

  const users = (await listUsers()).filter((u) => u.status === "active" && !u.mergedInto && u.role !== "guest");
  for (const u of users) {
    const b = birthdayMonthDay(u.birthday);
    if (!b || b.month !== m || b.day !== d) continue;
    await sendPush([u.id], {
      title: `🎂 Chúc mừng sinh nhật ${u.name}!`,
      body: "Cả nhà Ride or Die chúc bạn tuổi mới vạn dặm bình an, đi đâu cũng vui 🏍️",
      url: "/profile",
      tag: `bday-${u.id}`,
    });
    await sendPush(
      "everyone",
      { title: `🎂 Hôm nay sinh nhật ${u.name}`, body: "Gửi một lời chúc tới đồng đội nhé!", url: `/members/${u.id}`, tag: `bday-${u.id}` },
      { except: u.id },
    );
    done.push(`birthday:${u.id}`);
  }

  const thursday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 4;
  if (thursday && weekendIsFree(await toursWithPeople(), today)) {
    const top = (await wishGroups())[0];
    const { sat, sun } = thisWeekend(today);
    // Personal greeting, like the question on the home page.
    for (const u of users) {
      await sendPush([u.id], {
        title: `${u.name} ơi, cuối tuần này cậu muốn đi đâu?`,
        body: top
          ? `Cuối tuần ${sat.slice(8)}–${sun.slice(8)}/${sun.slice(5, 7)} chưa có tour. ${top.people.length} người đang muốn đi ${top.place}, bạn thì sao?`
          : `Cuối tuần ${sat.slice(8)}–${sun.slice(8)}/${sun.slice(5, 7)} chưa có tour. Gợi ý một điểm đến cho cả nhóm nhé!`,
        url: "/",
        tag: `weekend-${sat}`,
      });
    }
    done.push("weekend");
  }

  return Response.json({ ok: true, today, done });
}
