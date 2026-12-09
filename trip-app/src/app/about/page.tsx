import Image from "next/image";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import PhotoMosaic from "@/components/places/PhotoMosaic";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { randomAlbumPhotos } from "@/lib/album";
import { findUserById } from "@/lib/db/users";
import { FOUNDER_ID } from "@/lib/roles";
import logo from "../../../public/logo.jpg";
import chanMay from "../../../public/about/deo-gio-chan-may.jpg";
import phuDieu from "../../../public/about/buc-phu-dieu.jpg";
import deoGiang from "../../../public/about/dinh-deo-giang.jpg";

export const metadata = { title: "Về Ride or Die" };

/** Our road rules, written as what the group believes rather than a list of bans. */
const RULES: { icon: string; title: string; text: string }[] = [
  {
    icon: "🤝",
    title: "Không ai bị bỏ lại phía sau",
    text: "Đi cùng nhau thì về cùng nhau. Xe ai trục trặc, cả đoàn dừng. Người chậm nhất quyết định tốc độ của đoàn, không phải người nhanh nhất.",
  },
  {
    icon: "🪖",
    title: "An toàn trước, cảm xúc sau",
    text: "Mũ fullface, áo giáp, găng tay, giày cao cổ là trang phục, không phải tuỳ chọn. Đã uống rượu bia thì không cầm lái. Mệt thì nghỉ, không cố.",
  },
  {
    icon: "🏍️",
    title: "Giữ đội hình",
    text: "Dẫn đoàn đi đầu, chốt đoàn đi cuối, không ai vượt dẫn đoàn. Giữ khoảng cách, đi so le, xi nhan và ra hiệu tay để người phía sau biết.",
  },
  {
    icon: "🔧",
    title: "Xe tốt mới đi xa",
    text: "Kiểm tra lốp, phanh, xích, dầu, đèn trước mỗi chuyến. Chuẩn bị xe là tôn trọng thời gian của cả đoàn.",
  },
  {
    icon: "🛣️",
    title: "Đường là của chung",
    text: "Tôn trọng luật giao thông và người dân nơi mình đi qua. Không lạng lách, không rú ga trong khu dân cư. Bộ đồ đen không phải để doạ ai.",
  },
  {
    icon: "⏰",
    title: "Đúng giờ là giữ lời",
    text: "Hẹn mấy giờ, có mặt giờ đó. Một người trễ mười phút là cả đoàn trễ mười phút.",
  },
  {
    icon: "💸",
    title: "Tiền bạc rõ ràng",
    text: "Chi phí ghi lại đầy đủ, chia sòng phẳng, chuyển khoản sau tour. Anh em đi với nhau lâu dài nhờ những điều nhỏ như vậy.",
  },
  {
    icon: "🌱",
    title: "Đi qua chỉ để lại dấu bánh xe",
    text: "Rác mang theo, mang về. Giữ cho những cung đường đẹp vẫn đẹp cho những đoàn đến sau.",
  },
];

export default async function AboutPage() {
  const [user, founder, photos] = await Promise.all([getCurrentUser(), findUserById(FOUNDER_ID), randomAlbumPhotos(20)]);
  const founderCard = (
    <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
      <Avatar url={founder?.avatarUrl ?? ""} size={52} />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Hùng Bùi</p>
        <p className="text-sm text-gold">Người sáng lập</p>
      </div>
      {user && founder && <span className="text-dim">›</span>}
    </div>
  );

  return (
    <>
      <PageHeader title="Về Ride or Die" back={<BackLink href="/" />} />

      <div className="relative">
        <Image
          src={chanMay}
          alt="Cả đoàn ở Đèo Gió Chân Mây"
          priority
          placeholder="blur"
          sizes="(max-width: 448px) 100vw, 448px"
          className="h-auto w-full"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg/70 to-transparent px-4 pb-4 pt-16">
          <div className="flex items-end gap-3">
            <Image src={logo} alt="" sizes="64px" className="h-16 w-16 rounded-2xl shadow-lg shadow-black/40" />
            <div>
              <h2 className="text-2xl font-extrabold tracking-wide text-gold">RIDE OR DIE</h2>
              <p className="text-sm font-semibold uppercase tracking-widest text-ink/80">No one is left behind</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-4 pb-10">
        <section className="rounded-2xl bg-gradient-to-br from-ember/25 to-gold/10 p-5 text-center ring-1 ring-ember/30">
          <p className="text-4xl font-extrabold tabular-nums text-gold">100.000+ km</p>
          <p className="mt-1 font-semibold">đồng hành cùng nhau</p>
          <p className="text-xs text-dim">tính đến tháng 12/2026</p>
        </section>

        <section className="space-y-3">
          <h3 className="text-lg font-bold text-gold">Câu chuyện</h3>
          <p className="leading-relaxed text-ink/85">
            Ride or Die bắt đầu từ <b className="text-ink">Biệt đội Lầy Lội</b>: một nhóm anh em mê xe, mê đường, cứ rảnh là rủ nhau lên
            đường, nắng mưa bùn đất gì cũng đi. Đi nhiều thành quen, quen rồi thành nhà.
          </p>
          <p className="leading-relaxed text-ink/85">
            Từ những chuyến đi ấy, nhóm lớn dần và mang cái tên <b className="text-ink">Ride or Die</b>, với một lời hứa đơn giản in trên
            logo: <i>không ai bị bỏ lại phía sau</i>.
          </p>
          {user && founder ? <Link href={`/members/${founder.id}`}>{founderCard}</Link> : founderCard}
        </section>

        <figure className="-mx-4">
          <Image
            src={phuDieu}
            alt="Cả đoàn bên bức phù điêu đá"
            placeholder="blur"
            sizes="(max-width: 448px) 100vw, 448px"
            className="h-auto w-full"
          />
        </figure>

        <section className="space-y-3">
          <div>
            <h3 className="text-lg font-bold text-gold">Chúng tôi đi tour như thế nào</h3>
            <p className="text-sm text-dim">Không phải luật lệ, mà là những điều cả nhóm cùng tin.</p>
          </div>
          <ol className="space-y-2.5">
            {RULES.map((r, i) => (
              <li key={r.title} className="flex gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ember/15 text-xl">{r.icon}</span>
                <div className="min-w-0">
                  <p className="font-semibold">
                    <span className="text-ember">{i + 1}.</span> {r.title}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-dim">{r.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <figure className="-mx-4">
          <Image
            src={deoGiang}
            alt="Cả đoàn dừng chân ở đỉnh Đèo Giàng"
            placeholder="blur"
            sizes="(max-width: 448px) 100vw, 448px"
            className="h-auto w-full"
          />
          <figcaption className="px-4 pt-2 text-center text-xs text-dim">Đỉnh Đèo Giàng</figcaption>
        </figure>

        <section className="space-y-3 text-center">
          <p className="text-lg font-bold">Hẹn gặp trên những cung đường 🏍️</p>
          {user ? (
            <Link href="/" className="inline-block rounded-full bg-ember px-5 py-2.5 font-semibold text-white">
              Xem các chuyến đi
            </Link>
          ) : (
            <div className="flex justify-center gap-2 whitespace-nowrap">
              <Link href="/register" className="rounded-full bg-ember px-5 py-2.5 font-semibold text-white">
                Đăng ký
              </Link>
              <Link href="/" className="rounded-full px-5 py-2.5 font-semibold ring-1 ring-line">
                Xem chuyến đi
              </Link>
            </div>
          )}
        </section>

        {/* 20 random photos from the place albums: different on every visit. */}
        {photos.length > 0 && (
          <section className="-mx-4 space-y-2">
            <div className="flex items-baseline justify-between px-4">
              <h3 className="text-lg font-bold text-gold">📷 Trên những cung đường</h3>
              <Link href="/places" className="text-sm font-semibold text-ember">
                Xem album ›
              </Link>
            </div>
            <div className="px-1">
              <PhotoMosaic urls={photos} />
            </div>
          </section>
        )}
      </div>
    </>
  );
}
