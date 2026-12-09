import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { ADMIN, MEMBER, MEMBER_FOR_ADMIN, VISITOR, type Section } from "@/lib/guide-content";

export const metadata = { title: "Hướng dẫn" };

/** How-to for the viewer's role: visitor (not logged in), member or admin. */
export default async function GuidePage() {
  const user = await getCurrentUser();
  const role = !user ? "visitor" : user.role === "admin" ? "admin" : "member";
  const intro = {
    visitor:
      "Bạn chưa đăng nhập: có thể xem tour, khoảnh khắc, đội hình, những nơi đã ghé qua và xin tham gia tour sắp diễn ra. Đăng ký hoặc đăng nhập để dùng đủ tính năng.",
    member: "Những việc bạn làm được với tài khoản thành viên.",
    admin: "Những việc riêng của admin, và phần dùng app chung với mọi thành viên.",
  }[role];
  const sections: { label?: string; list: Section[] }[] =
    role === "visitor"
      ? [{ list: VISITOR }]
      : role === "member"
        ? [{ list: MEMBER }]
        : [
            { label: "Việc của admin", list: ADMIN },
            { label: "Dùng app như thành viên", list: MEMBER_FOR_ADMIN },
          ];

  return (
    <>
      <PageHeader title="Hướng dẫn" />
      <div className="space-y-6 p-4">
        <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
          <span className="rounded-full bg-ember/15 px-2.5 py-0.5 text-xs font-semibold text-ember">
            {role === "visitor" ? "Khách xem" : role === "member" ? "Thành viên" : "Admin"}
          </span>
          <p className="mt-2 text-sm text-dim">{intro}</p>
          {role === "visitor" && (
            <div className="mt-3 flex gap-2">
              <Link href="/login" className="flex-1 rounded-xl bg-ember py-2.5 text-center text-sm font-semibold text-white">
                Đăng nhập
              </Link>
              <Link href="/register" className="flex-1 rounded-xl py-2.5 text-center text-sm font-semibold ring-1 ring-line">
                Đăng ký
              </Link>
            </div>
          )}
        </div>

        <Link
          href="/about"
          className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-ember/20 to-gold/10 p-4 ring-1 ring-ember/30 active:opacity-80"
        >
          <span className="text-2xl">🏍️</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Về Ride or Die</span>
            <span className="block text-sm text-dim">Câu chuyện của nhóm và cách chúng tôi đi tour</span>
          </span>
          <span className="text-dim">›</span>
        </Link>

        {sections.map((group, gi) => (
          <div key={gi} className="space-y-5">
            {group.label && <h2 className="px-1 text-lg font-bold text-gold">{group.label}</h2>}
            {group.list.map((s) => (
              <section key={s.title} className="space-y-2">
                <h3 className="px-1 text-sm font-semibold uppercase tracking-wider text-dim">{s.title}</h3>
                <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                  {s.topics.map((t) => (
                    <details key={t.title} className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 active:bg-raised [&::-webkit-details-marker]:hidden">
                        <span className="text-xl">{t.icon}</span>
                        <span className="flex-1 font-semibold">{t.title}</span>
                        <span className="text-dim transition group-open:rotate-90">›</span>
                      </summary>
                      <div className="space-y-3 px-4 pb-4 text-sm leading-relaxed text-ink/85">
                        <ol className="space-y-2">
                          {t.steps.map((step, i) => (
                            <li key={i} className="flex gap-2.5">
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ember/15 text-xs font-bold text-ember">
                                {i + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                        {t.notes?.map((n, i) => (
                          <p key={i} className="rounded-xl bg-gold/10 px-3 py-2 text-gold ring-1 ring-gold/25">
                            💡 {n}
                          </p>
                        ))}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
