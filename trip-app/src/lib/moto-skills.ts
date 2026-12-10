import type { MotoBike } from "@/lib/solo-games";

/** Each ride's own skill in "Bốc Đầu". */
export type MotoSkill = {
  name: string;
  icon: string;
  /** What it does, for the bike picker. */
  desc: string;
  /** Seconds it lasts (0: at once). */
  duration: number;
  /** Seconds before it can be used again, counted from when it was used. */
  cooldown: number;
  color: string;
};

export const MOTO_SKILLS: Record<MotoBike, MotoSkill> = {
  r15: {
    name: "Nằm rạp",
    icon: "💨",
    desc: "Rạp người 2 giây: phá tung cọc, rào, lốp, đá, chó và trâu, chui qua barie kể cả khi đang bay, điểm quãng đường ×1,5.",
    duration: 2,
    cooldown: 8,
    color: "#38bdf8",
  },
  mt15: {
    name: "Bốc đầu dài",
    icon: "🔥",
    desc: "Bốc đầu 3 giây: không sợ đinh, ổ gà, nước hay bùn.",
    duration: 3,
    cooldown: 10,
    color: "#f97316",
  },
  tfx: {
    name: "Nhảy kép",
    icon: "🦘",
    desc: "Nhảy thêm một lần ngay trên không (dưới đất thì nhảy thường, chưa tốn chiêu).",
    duration: 0,
    cooldown: 6,
    color: "#a3e635",
  },
  exciter: {
    name: "Vợt chó",
    icon: "🐕",
    desc: "Mở khoá: đăng nhập + 8.386 bá khí. Chạy Exciter thì ven đường có chó: lướt qua là tóm (chó nhỏ +10, chó to +20 bá khí). Kỹ năng: 4 giây tóm luôn chó chạy ra giữa đường thay vì đâm (+10 bá khí).",
    duration: 4,
    cooldown: 12,
    color: "#2563eb",
  },
  z1000: {
    name: "Gầm máy",
    icon: "🦁",
    desc: "Tiếng pô dọa chó, trâu chạy mất và làm vỡ đá rơi trên màn hình.",
    duration: 0,
    cooldown: 12,
    color: "#22c55e",
  },
  xr190l: {
    name: "Nhún cào cào",
    icon: "🦗",
    desc: "Siêu nhảy, cao vượt cả xe tải. Đang bay thì bật thêm một nhịp.",
    duration: 0,
    cooldown: 8,
    color: "#eab308",
  },
  cl500: {
    name: "Lội suối",
    icon: "🌊",
    desc: "4 giây không bị nước, bùn hay đinh làm chậm; +5 mỗi lần té nước, cán đinh.",
    duration: 4,
    cooldown: 10,
    color: "#06b6d4",
  },
  rebel300: {
    name: "Ga đều",
    icon: "🐢",
    desc: "Thời gian chậm lại 40% trong 3 giây, dễ canh nhịp.",
    duration: 3,
    cooldown: 5,
    color: "#c084fc",
  },
  h48: {
    name: "Khung thép",
    icon: "🛡️",
    desc: "Khiên đỡ một cú đâm, giữ tối đa 8 giây.",
    duration: 8,
    cooldown: 16,
    color: "#f59e0b",
  },
  gs1250: {
    name: "Đèn trợ sáng",
    icon: "🔦",
    desc: "Mở khoá: 2.555 bá khí (không cần đăng nhập). 10 giây xua sương mù, soi sáng màn đêm, soi rõ đinh và báo trước vật cản ở mép màn hình. Dẫn đoàn: điểm thêm 15%.",
    duration: 10,
    cooldown: 16,
    color: "#fde047",
  },
  bicycle: {
    name: "Vác xe",
    icon: "🚶",
    desc: "2 giây vác xe đi xuyên mọi vật cản (chậm một nửa). Xe đạp không bao giờ bị đinh làm chậm.",
    duration: 2,
    cooldown: 12,
    color: "#4ade80",
  },
  tractor: {
    name: "Húc tung",
    icon: "🚜",
    desc: "3 giây húc tung cọc, rào, lốp, đá, thú (+5 mỗi cái). Không húc được xe tải và barie.",
    duration: 3,
    cooldown: 12,
    color: "#ef4444",
  },
  dibo: {
    name: "Chạy nước rút",
    icon: "🏃",
    desc: "Mở khoá: 1.111 bá khí (không cần đăng nhập). Đi bộ xuyên mọi vật cản tới 1000 điểm, gặp Kim Anh, rồi bị Vinh hỏi tội và đấm bay sạch điểm… xong được nhận một xe ngẫu nhiên, chơi lại từ đầu bằng xe đó. Kỹ năng: 4 giây chạy nhanh gấp đôi, điểm ×1,5; dùng liên tục thì gặp Kim Anh sau khoảng 30 giây. Bảng xếp hạng riêng.",
    duration: 4,
    cooldown: 6,
    color: "#34d399",
  },
  wheelchair: {
    name: "Ưu tiên",
    icon: "♿",
    desc: "Mọi vật cản đang trên màn hình đều nhường đường.",
    duration: 0,
    cooldown: 20,
    color: "#60a5fa",
  },
};
