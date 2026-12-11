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
  /** Not on a button: it comes on by itself when it's needed (and ready). */
  auto?: boolean;
};

export const MOTO_SKILLS: Record<MotoBike, MotoSkill> = {
  r15: {
    name: "Nằm rạp",
    icon: "💨",
    desc: "Rạp người 3 giây: phá tung cọc, rào, lốp, đá, chó và trâu, chui qua barie kể cả khi đang bay, điểm quãng đường ×1,5.",
    duration: 3,
    cooldown: 8,
    color: "#38bdf8",
  },
  mt15: {
    name: "Bốc đầu dài",
    icon: "🔥",
    desc: "Bốc đầu 4 giây, điểm quãng đường +30%: không sợ đinh, ổ gà, nước hay bùn, cọc nhỏ thì bánh trước gạt đổ; nhảy lên vẫn giữ bốc đầu, đáp xuống chạy tiếp trên bánh sau.",
    duration: 4,
    cooldown: 8,
    color: "#f97316",
  },
  tfx: {
    name: "Nhảy kép",
    icon: "🦘",
    desc: "Nhảy thêm một lần ngay trên không (dưới đất thì nhảy thường, chưa tốn chiêu). Sau cú nhảy kép, đáp trúng vật cản không chết mà dẫm vỡ nó thành 30 bá khí.",
    duration: 0,
    cooldown: 6,
    color: "#a3e635",
  },
  exciter: {
    name: "Vợt chó",
    icon: "🐕",
    desc: "Mở khoá: đăng nhập + 8.386 bá khí, dùng được 15 ngày (hết hạn thì mở lại). Chạy Exciter thì ven đường có chó: lướt qua là tóm (chó nhỏ +7, chó to +17 bá khí), chó chạy ra giữa đường cũng bị tóm luôn thay vì đâm (+7). Kỹ năng: 4 giây mọi vật cản (trừ vệt nứt) hoá thành chó to nhỏ ngẫu nhiên và bị tóm luôn.",
    duration: 4,
    cooldown: 13,
    color: "#2563eb",
  },
  z1000: {
    name: "Gầm máy",
    icon: "🦁",
    desc: "Tiếng pô làm mọi vật cản trên màn hình (trừ vệt nứt) vỡ tan, mỗi cái thành 10 bá khí.",
    duration: 0,
    cooldown: 12,
    color: "#22c55e",
  },
  xr190l: {
    name: "Nhún cào cào",
    icon: "🦗",
    desc: "Siêu nhảy, cao vượt cả xe tải. Đang bay thì bật thêm một nhịp.",
    duration: 0,
    cooldown: 4,
    color: "#eab308",
  },
  cl500: {
    name: "Lội suối",
    icon: "🌊",
    desc: "Tự bật khi lội vào nước, bùn (nếu đã hồi xong), không cần bấm. 4 giây không bị nước, bùn hay đinh làm chậm; +5 điểm mỗi lần té nước, cán đinh, té nước còn được +5 bá khí. Lội qua nước, bùn thì mọi vật phẩm đang dùng được làm mới đủ giờ (15 hoặc 8 giây).",
    duration: 4,
    cooldown: 10,
    color: "#06b6d4",
    auto: true,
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
    desc: "Khiên đỡ 2 cú đâm, giữ tối đa 8 giây.",
    duration: 8,
    cooldown: 12,
    color: "#f59e0b",
  },
  gs1250: {
    name: "Đèn trợ sáng",
    icon: "🔦",
    desc: "Mở khoá: 3.836 bá khí (không cần đăng nhập). 10 giây xua sương mù, soi sáng màn đêm, soi rõ đinh và báo trước vật cản ở mép màn hình; bật đèn lúc trời tối thì điểm quãng đường +25%. Dẫn đoàn: điểm thêm 15%.",
    duration: 10,
    cooldown: 16,
    color: "#fde047",
  },
  bicycle: {
    name: "Vác xe",
    icon: "🚶",
    desc: "3 giây vác xe đi xuyên mọi vật cản (chỉ chậm 20%). Xe đạp không bao giờ bị đinh làm chậm.",
    duration: 3,
    cooldown: 10,
    color: "#4ade80",
  },
  tractor: {
    name: "Húc tung",
    icon: "🚜",
    desc: "4 giây húc tung cọc, rào, lốp, đá, thú, mỗi cái thành 10 bá khí. Không húc được xe tải và barie.",
    duration: 4,
    cooldown: 12,
    color: "#ef4444",
  },
  dibo: {
    name: "Chạy nước rút",
    icon: "🏃",
    desc: "Mở khoá: 1.111 bá khí (không cần đăng nhập). Đi bộ xuyên mọi vật cản tới 1000 điểm, gặp Kim Anh, rồi bị Vinh hỏi tội và đấm bay sạch điểm… xong được bồi thường một xe và 2 vật phẩm khác nhau ngẫu nhiên, chơi lại từ đầu bằng xe đó. Kỹ năng: 4 giây chạy nhanh gấp đôi, điểm ×1,5; dùng liên tục thì gặp Kim Anh sau khoảng 30 giây. Bảng xếp hạng riêng.",
    duration: 4,
    cooldown: 6,
    color: "#34d399",
  },
  wheelchair: {
    name: "Ưu tiên",
    icon: "♿",
    desc: "Mọi vật cản đang trên màn hình đều nhường đường.",
    duration: 0,
    cooldown: 11,
    color: "#60a5fa",
  },
};
