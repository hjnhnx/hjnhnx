// Ride or Die City's quests, in two kinds (a plan, to be wired in): the daily ones (each once a day, a little bá khí, again
// tomorrow) and the system ones (for good: counters of what one's done in town, each with milestones further and further
// out, the rewards bigger: bá khí, a face to wear, at the last a title). Pure: shared by the phone and the server.

import type { FaceId } from "./look";

/* ------------------------------------------------------------------ daily ------------------------------------------------------------------ */

export type Daily = { id: string; icon: string; name: string; hint: string; reward: number };
/** Fifteen a day, from what there is to do in town (the dear ones paying back more than they cost). */
export const DAILIES: Daily[] = [
  { id: "eat", icon: "🍜", name: "Ăn một bát phở", hint: "Vào Quán phở, gọi phở bò hoặc phở gà", reward: 10 },
  { id: "coffee", icon: "☕", name: "Cà phê sáng", hint: "Vào tiệm Cà phê, gọi một ly", reward: 5 },
  { id: "sea", icon: "🌊", name: "Ngắm biển đảo", hint: "Ngồi trên ghế bên bờ biển", reward: 10 },
  { id: "fair", icon: "🎡", name: "Dạo khu vui chơi", hint: "Đi vào khu vui chơi", reward: 10 },
  { id: "visit", icon: "🏡", name: "Ghé nhà hàng xóm", hint: "Bước vào sân nhà một người chơi khác", reward: 15 },
  { id: "chat", icon: "👋", name: "Chào mọi người", hint: "Gửi một câu chat khi đang online", reward: 5 },
  { id: "race", icon: "🏁", name: "Chạy một vòng đua", hint: "Thuê mô tô ở trường đua, chạy hết một vòng", reward: 20 },
  { id: "order", icon: "🛵", name: "Gọi đồ ăn giao tận nơi", hint: "Đặt món trong app trên điện thoại và ra nhận hàng", reward: 10 },
  { id: "tent", icon: "⛺", name: "Chợp mắt trong lều", hint: "Vào một lều ở rừng thông và ngủ", reward: 10 },
  { id: "lift", icon: "🚕", name: "Đi nhờ một chuyến xe", hint: "Lên một ô tô hoặc xe cảnh sát rồi xuống xe", reward: 10 },
  { id: "tower", icon: "🗼", name: "Ngắm thành phố từ trên cao", hint: "Lên đài quan sát", reward: 15 },
  { id: "balloon", icon: "🎈", name: "Bay khinh khí cầu", hint: "Mua vé ở bãi khinh khí cầu ven hồ", reward: 25 },
  { id: "ride", icon: "🏍️", name: "Dạo phố bằng xe riêng", hint: "Lái xe của bạn đủ 2 km", reward: 10 },
  { id: "photo", icon: "📸", name: "Chụp ảnh kỷ niệm", hint: "Vào Tiệm ảnh, chụp một tấm", reward: 5 },
  { id: "sing", icon: "🎤", name: "Hát một bài", hint: "Vào Karaoke, hát một bài", reward: 5 },
];

/* ------------------------------------------------------------------ system ------------------------------------------------------------------ */

/** A milestone: what to have done (the counter at `n`), and what it pays. */
export type Achievement = {
  id: string;
  group: string;
  icon: string;
  name: string;
  /** the counter it's on, and how far (or, `best` ones: a time to get under, seconds) */
  counter: string;
  n: number;
  reward: { coins: number; apples?: number; face?: FaceId; title?: string };
};

// how far each counter's milestones go
// (finely stepped, the last within reach: no milestone wants tens of thousands of anything)
const COUNT = [1, 3, 5, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500];
const BIG = [1, 10, 25, 50, 100, 150, 200, 300, 500, 750, 1000, 1500];
const KM = [1, 2, 5, 10, 20, 30, 50, 75, 100, 150, 200, 300];
const FEW = [1, 2, 3, 5, 10, 15, 25, 50, 100];

/**
 * The counters (what's counted, said with `{n}` for the number), their milestones, how much the first pays (each further
 * one more, up to a cap), the faces some milestones unlock, and the title the last one gives.
 */
const COUNTERS: {
  id: string;
  group: string;
  icon: string;
  say: string;
  steps: number[];
  base: number;
  faces?: Record<number, FaceId>;
  title: string;
}[] = [
  // eating, drinking, the backpack
  { id: "pho", group: "Ăn uống", icon: "🍜", say: "Ăn {n} bát phở", steps: COUNT, base: 5, faces: { 10: "smile" }, title: "Thánh Phở" },
  {
    id: "coffee",
    group: "Ăn uống",
    icon: "☕",
    say: "Uống {n} ly cà phê",
    steps: COUNT,
    base: 5,
    faces: { 10: "sleepy" },
    title: "Cú Đêm",
  },
  { id: "grocery", group: "Ăn uống", icon: "🛒", say: "Mua {n} món ở Tạp hoá", steps: COUNT, base: 4, title: "Khách Ruột Tạp Hoá" },
  { id: "bag", group: "Ăn uống", icon: "🎒", say: "Dùng {n} món trong balo", steps: COUNT, base: 4, title: "Balo Thần Kỳ" },
  { id: "clinic", group: "Ăn uống", icon: "💉", say: "Truyền nước {n} lần ở Phòng khám", steps: FEW, base: 5, title: "Bệnh Nhân Quen" },
  { id: "order", group: "Ăn uống", icon: "🛵", say: "Nhận {n} đơn đồ ăn giao tận nơi", steps: COUNT, base: 8, title: "Vua Gọi Ship" },
  // sleep
  { id: "tent", group: "Nghỉ ngơi", icon: "⛺", say: "Ngủ lều {n} lần", steps: COUNT, base: 6, title: "Dân Phượt Rừng Thông" },
  { id: "homestay", group: "Nghỉ ngơi", icon: "🏨", say: "Ngủ homestay {n} đêm", steps: FEW, base: 10, title: "Khách VIP Homestay" },
  { id: "sit", group: "Nghỉ ngơi", icon: "🪑", say: "Ngồi ghế đá, khúc gỗ {n} lần", steps: COUNT, base: 3, title: "Chuyên Gia Ngồi Chơi" },
  // on foot
  { id: "walk", group: "Di chuyển", icon: "🚶", say: "Đi bộ {n} km", steps: KM, base: 5, title: "Lữ Khách" },
  { id: "run", group: "Di chuyển", icon: "🏃", say: "Chạy bộ {n} km", steps: KM, base: 6, title: "Marathon" },
  { id: "jump", group: "Di chuyển", icon: "⤒", say: "Nhảy {n} lần", steps: BIG, base: 2, title: "Lò Xo" },
  { id: "tp", group: "Di chuyển", icon: "🧭", say: "Teleport {n} lần", steps: COUNT, base: 3, title: "Dịch Chuyển Tức Thời" },
  // one's own bikes
  { id: "ride", group: "Xe riêng", icon: "🏍️", say: "Lái xe riêng {n} km", steps: KM, base: 8, title: "Biker Thành Phố" },
  {
    id: "fuel",
    group: "Xe riêng",
    icon: "⛽",
    say: "Đổ {n} lít xăng",
    steps: [5, 10, 25, 50, 100, 150, 250, 400, 600, 1000],
    base: 5,
    title: "Đại Gia Xăng Dầu",
  },
  { id: "wash", group: "Xe riêng", icon: "🧽", say: "Rửa xe {n} lần", steps: COUNT, base: 5, title: "Xe Lúc Nào Cũng Bóng" },
  { id: "oil", group: "Xe riêng", icon: "🛢️", say: "Thay dầu {n} lần", steps: FEW, base: 10, title: "Thợ Máy Tại Gia" },
  { id: "paint", group: "Xe riêng", icon: "🎨", say: "Sơn xe {n} lần", steps: FEW, base: 5, title: "Nghệ Sĩ Sơn Xe" },
  {
    id: "bikes",
    group: "Xe riêng",
    icon: "🏍️",
    say: "Sở hữu {n} xe",
    steps: [1, 2, 3, 5, 8, 12, 16, 20, 25, 29],
    base: 20,
    title: "Nhà Sưu Tầm Xe",
  },
  { id: "sold", group: "Xe riêng", icon: "💰", say: "Bán lại {n} xe", steps: FEW, base: 10, title: "Cò Xe" },
  // the race track
  { id: "rent", group: "Đua xe", icon: "🏁", say: "Thuê xe đua {n} lần", steps: COUNT, base: 5, title: "Khách Quen Trường Đua" },
  {
    id: "laps",
    group: "Đua xe",
    icon: "🏁",
    say: "Chạy hết {n} vòng đua",
    steps: COUNT,
    base: 10,
    faces: { 10: "angry" },
    title: "Tay Đua Lão Luyện",
  },
  {
    id: "lapbest",
    group: "Đua xe",
    icon: "⏱️",
    say: "Một vòng đua dưới {n} giây",
    steps: [60, 50, 45, 40, 36, 33, 30, 28, 26, 25, 24, 23],
    base: 15,
    title: "Quỷ Tốc Độ",
  },
  // getting about
  { id: "car", group: "Đi nhờ", icon: "🚕", say: "Đi nhờ ô tô {n} chuyến", steps: COUNT, base: 5, title: "Hành Khách Quen" },
  { id: "police", group: "Đi nhờ", icon: "🚓", say: "Đi nhờ xe cảnh sát {n} chuyến", steps: COUNT, base: 8, title: "Bạn Của Cảnh Sát" },
  { id: "knock", group: "Đi nhờ", icon: "💥", say: "Bị ô tô tông {n} lần", steps: FEW, base: 5, title: "Mình Đồng Da Sắt" },
  // seeing the town
  { id: "tower", group: "Tham quan", icon: "🗼", say: "Lên đài quan sát {n} lần", steps: COUNT, base: 10, title: "Người Ngắm Mây" },
  {
    id: "balloon",
    group: "Tham quan",
    icon: "🎈",
    say: "Bay khinh khí cầu {n} lần",
    steps: COUNT,
    base: 15,
    title: "Phi Công Khinh Khí Cầu",
  },
  {
    id: "fair",
    group: "Tham quan",
    icon: "🎡",
    say: "Dạo khu vui chơi {n} lần",
    steps: COUNT,
    base: 4,
    faces: { 10: "crazy" },
    title: "Trẻ Mãi Không Già",
  },
  { id: "rides", group: "Tham quan", icon: "🎢", say: "Chơi trò ở khu vui chơi {n} lần", steps: COUNT, base: 4, title: "Vua Trò Chơi" },
  {
    id: "sea",
    group: "Tham quan",
    icon: "🌊",
    say: "Ngắm biển {n} lần",
    steps: COUNT,
    base: 4,
    faces: { 10: "cool" },
    title: "Người Của Biển",
  },
  { id: "photo", group: "Tham quan", icon: "📸", say: "Chụp {n} tấm ảnh", steps: COUNT, base: 4, title: "Nhiếp Ảnh Gia" },
  { id: "sing", group: "Tham quan", icon: "🎤", say: "Hát {n} bài karaoke", steps: COUNT, base: 4, title: "Ca Sĩ Thành Phố" },
  // friends
  {
    id: "chat",
    group: "Bạn bè",
    icon: "💬",
    say: "Gửi {n} câu chat",
    steps: BIG,
    base: 3,
    faces: { 100: "cry" },
    title: "Cây Hài Thành Phố",
  },
  { id: "dm", group: "Bạn bè", icon: "✉️", say: "Nhắn {n} tin riêng", steps: BIG, base: 3, title: "Người Kết Nối" },
  { id: "ring", group: "Bạn bè", icon: "📞", say: "Gọi bạn bè {n} cuộc", steps: COUNT, base: 4, title: "Tổng Đài Viên" },
  { id: "answer", group: "Bạn bè", icon: "🧭", say: "Nhận lời tới chỗ bạn {n} lần", steps: COUNT, base: 4, title: "Gọi Là Có Mặt" },
  {
    id: "visit",
    group: "Bạn bè",
    icon: "🏡",
    say: "Ghé sân nhà hàng xóm {n} lần",
    steps: COUNT,
    base: 6,
    faces: { 10: "smirk" },
    title: "Hàng Xóm Thân Thiện",
  },
  { id: "logs", group: "Nghỉ ngơi", icon: "🔥", say: "Ngồi khúc gỗ bên lửa trại {n} lần", steps: COUNT, base: 3, title: "Người Giữ Lửa" },
  {
    id: "rested",
    group: "Nghỉ ngơi",
    icon: "☀️",
    say: "Ngủ dậy tỉnh táo 100% {n} lần",
    steps: COUNT,
    base: 5,
    title: "Ngủ Ngon Như Em Bé",
  },
  // the post office, the clubhouse, the arcade
  { id: "post", group: "Bưu điện & Clubhouse", icon: "📮", say: "Ghé Bưu điện {n} lần", steps: COUNT, base: 3, title: "Bưu Tá Danh Dự" },
  {
    id: "invite",
    group: "Bưu điện & Clubhouse",
    icon: "✉️",
    say: "Gửi {n} thư mời đi chơi cuối tuần",
    steps: FEW,
    base: 8,
    title: "Người Rủ Rê",
  },
  {
    id: "join",
    group: "Bưu điện & Clubhouse",
    icon: "🙋",
    say: "Nhận lời {n} thư mời cùng đi",
    steps: FEW,
    base: 8,
    title: "Đi Đâu Cũng Đi",
  },
  {
    id: "club",
    group: "Bưu điện & Clubhouse",
    icon: "🏍️",
    say: "Ghé Clubhouse {n} lần",
    steps: COUNT,
    base: 3,
    title: "Hội Viên Trung Thành",
  },
  { id: "arcade", group: "Bưu điện & Clubhouse", icon: "🕹️", say: "Vào Khu trò chơi {n} lần", steps: COUNT, base: 3, title: "Game Thủ" },
  // protective gear
  {
    id: "gearpts",
    group: "Đồ bảo hộ",
    icon: "🛡️",
    say: "Đạt {n} điểm bảo hộ",
    steps: [5, 10, 25, 37, 50, 62, 75, 87, 100],
    base: 10,
    title: "Giáp Trụ Toàn Thân",
  },
  {
    id: "gearbuy",
    group: "Đồ bảo hộ",
    icon: "🪖",
    say: "Mua {n} món đồ bảo hộ",
    steps: [1, 2, 4, 6, 8, 10, 12],
    base: 8,
    title: "Tín Đồ An Toàn",
  },
  // the funfair's stalls
  { id: "kem", group: "Quầy khu vui chơi", icon: "🍦", say: "Mua {n} cây kem", steps: COUNT, base: 2, title: "Vua Kem" },
  { id: "bong", group: "Quầy khu vui chơi", icon: "🍿", say: "Mua {n} gói bỏng ngô", steps: COUNT, base: 2, title: "Mọt Bỏng Ngô" },
  { id: "keo", group: "Quầy khu vui chơi", icon: "🍡", say: "Mua {n} que kẹo bông", steps: COUNT, base: 2, title: "Hảo Ngọt" },
  { id: "mia", group: "Quầy khu vui chơi", icon: "🥤", say: "Mua {n} ly nước mía", steps: COUNT, base: 2, title: "Đệ Nhất Nước Mía" },
  {
    id: "snack",
    group: "Quầy khu vui chơi",
    icon: "🎒",
    say: "Ăn {n} món mua ở quầy khu vui chơi",
    steps: COUNT,
    base: 3,
    title: "Ăn Vặt Chuyên Nghiệp",
  },
  // the forest's apples
  { id: "applepick", group: "Táo rừng thông", icon: "🍎", say: "Nhặt {n} quả táo", steps: BIG, base: 3, title: "Người Hái Táo" },
  { id: "appleeat", group: "Táo rừng thông", icon: "😋", say: "Ăn {n} quả táo", steps: COUNT, base: 3, title: "Mỗi Ngày Một Quả Táo" },
  { id: "applesell", group: "Táo rừng thông", icon: "🛒", say: "Bán {n} quả táo cho Tạp hoá", steps: BIG, base: 3, title: "Lái Táo" },
  {
    id: "appleearn",
    group: "Táo rừng thông",
    icon: "💠",
    say: "Kiếm {n} bá khí từ bán táo",
    steps: [100, 200, 500, 1000, 2000, 3500, 5000, 10000, 15000, 25000],
    base: 10,
    title: "Tỷ Phú Táo",
  },
  {
    id: "appleday",
    group: "Táo rừng thông",
    icon: "🧺",
    say: "Nhặt đủ 5 quả táo trong {n} ngày",
    steps: COUNT,
    base: 6,
    title: "Chúa Tể Rừng Thông",
  },
  // life in town
  { id: "outfit", group: "Đời sống", icon: "👕", say: "Đổi trang phục {n} lần", steps: FEW, base: 5, title: "Fashionista" },
  { id: "dailies", group: "Đời sống", icon: "🎯", say: "Hoàn thành {n} nhiệm vụ hằng ngày", steps: BIG, base: 5, title: "Siêng Năng" },
  {
    id: "days",
    group: "Đời sống",
    icon: "📅",
    say: "Vào thành phố {n} ngày",
    steps: [1, 3, 7, 14, 30, 60, 100, 180, 365, 500, 730, 1000],
    base: 10,
    title: "Cư Dân Lâu Năm",
  },
  {
    id: "hours",
    group: "Đời sống",
    icon: "⏰",
    say: "Ở trong thành phố {n} giờ",
    steps: [1, 5, 10, 24, 50, 100, 250, 500, 1000, 2000],
    base: 10,
    title: "Không Muốn Về",
  },
  {
    id: "spend",
    group: "Đời sống",
    icon: "💠",
    say: "Tiêu {n} bá khí trong thành phố",
    steps: [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000],
    base: 10,
    title: "Đại Gia",
  },
];

/** Once-only milestones (not on a counter's ladder). */
const ONCE: Omit<Achievement, "counter" | "n">[] = [
  { id: "license", group: "Xe riêng", icon: "🎓", name: "Thi đỗ bằng lái", reward: { coins: 20 } },
  { id: "home-tent", group: "Nhà cửa", icon: "⛺", name: "Dựng lều trên ô đất của mình", reward: { coins: 20 } },
  { id: "home-h1", group: "Nhà cửa", icon: "🏠", name: "Xây nhà 1 tầng", reward: { coins: 40 } },
  { id: "home-h2", group: "Nhà cửa", icon: "🏡", name: "Xây nhà 2 tầng", reward: { coins: 80 } },
  { id: "home-h3", group: "Nhà cửa", icon: "🏘️", name: "Xây nhà 3 tầng", reward: { coins: 150 } },
  { id: "home-villa", group: "Nhà cửa", icon: "🏰", name: "Xây biệt thự", reward: { coins: 300, title: "Chủ Biệt Thự" } },
  { id: "home-edit", group: "Nhà cửa", icon: "🖌️", name: "Sửa nhà lần đầu", reward: { coins: 10 } },
  { id: "faces-all", group: "Đời sống", icon: "🎭", name: "Mở khoá đủ 8 biểu cảm", reward: { coins: 200, title: "Nghìn Gương Mặt" } },
  { id: "race-top", group: "Đua xe", icon: "🏆", name: "Đứng đầu bảng xếp hạng đua", reward: { coins: 300, title: "Vua Trường Đua" } },
  { id: "race-top3", group: "Đua xe", icon: "🥉", name: "Lọt top 3 bảng xếp hạng đua", reward: { coins: 100 } },
  { id: "empty-tank", group: "Xe riêng", icon: "⛽", name: "Chạy cạn bình xăng", reward: { coins: 10 } },
  { id: "oil-due", group: "Xe riêng", icon: "🛢️", name: "Để xe đến hạn thay dầu", reward: { coins: 10 } },
  { id: "dirty", group: "Xe riêng", icon: "🧽", name: "Để xe bẩn rồi mang đi rửa", reward: { coins: 10 } },
  {
    id: "fastest",
    group: "Xe riêng",
    icon: "🚀",
    name: "Sở hữu Speed Triple, xe nhanh nhất",
    reward: { coins: 300, title: "Tốc Độ Ánh Sáng" },
  },
  { id: "wheelchair", group: "Xe riêng", icon: "♿", name: "Lái xe lăn đi 1 km", reward: { coins: 15 } },
  { id: "full-tent", group: "Nghỉ ngơi", icon: "😴", name: "Ngủ lều đủ 5 phút, tỉnh táo 100%", reward: { coins: 15 } },
  { id: "tent-full2", group: "Nghỉ ngơi", icon: "👫", name: "Ngủ chung lều với một người chơi khác", reward: { coins: 20 } },
  { id: "balloon-night", group: "Tham quan", icon: "🌙", name: "Bay khinh khí cầu lúc đêm", reward: { coins: 20 } },
  { id: "tower-night", group: "Tham quan", icon: "🌃", name: "Lên đài quan sát lúc đêm", reward: { coins: 15 } },
  {
    id: "all-buildings",
    group: "Tham quan",
    icon: "🗺️",
    name: "Vào đủ tất cả cửa hàng, toà nhà có dịch vụ",
    reward: { coins: 100, title: "Thổ Địa" },
  },
  { id: "all-camps", group: "Nghỉ ngơi", icon: "🏕️", name: "Ngủ ở đủ 4 lều trong rừng thông", reward: { coins: 50 } },
  { id: "hungry", group: "Ăn uống", icon: "🥵", name: "Để đói tới mức không chạy nổi", reward: { coins: 5 } },
  { id: "full", group: "Ăn uống", icon: "😋", name: "Ăn no căng 100%", reward: { coins: 5 } },
  { id: "refund", group: "Ăn uống", icon: "↩️", name: "Để shipper chờ quá 2 phút", reward: { coins: 5 } },
  { id: "first-dm", group: "Bạn bè", icon: "✉️", name: "Gửi tin nhắn riêng đầu tiên", reward: { coins: 5 } },
  {
    id: "rich",
    group: "Đời sống",
    icon: "💎",
    name: "Có trong ví 5.000 bá khí cùng lúc",
    reward: { coins: 100, title: "Triệu Phú Bá Khí" },
  },
  { id: "gear-set1", group: "Đồ bảo hộ", icon: "🧰", name: "Có đủ 4 món bảo hộ loại Thường trở lên", reward: { coins: 30 } },
  { id: "gear-set2", group: "Đồ bảo hộ", icon: "🧰", name: "Có đủ 4 món bảo hộ loại Xịn trở lên", reward: { coins: 80 } },
  { id: "gear-set3", group: "Đồ bảo hộ", icon: "🏆", name: "Có đủ 4 món bảo hộ loại Pro", reward: { coins: 200, apples: 10 } },
  { id: "gear-lap", group: "Đồ bảo hộ", icon: "⏱️", name: "Chạy một vòng đua khi đủ bộ Pro", reward: { coins: 50 } },
  { id: "stall-all", group: "Quầy khu vui chơi", icon: "🎪", name: "Mua đủ 8 món ở 4 quầy khu vui chơi", reward: { coins: 30, apples: 3 } },
  { id: "stall-day", group: "Quầy khu vui chơi", icon: "🎡", name: "Mua ở cả 4 quầy trong một ngày", reward: { coins: 20 } },
  { id: "apple-first", group: "Táo rừng thông", icon: "🍏", name: "Nhặt quả táo đầu tiên", reward: { coins: 5, apples: 1 } },
  { id: "apple-90", group: "Táo rừng thông", icon: "📈", name: "Bán táo vào ngày giá từ 90 bá khí trở lên", reward: { coins: 50 } },
  { id: "apple-10", group: "Táo rừng thông", icon: "📉", name: "Bán táo vào ngày giá chỉ 10 bá khí", reward: { coins: 5 } },
  { id: "apple-full", group: "Táo rừng thông", icon: "🎒", name: "Có 20 quả táo trong balo cùng lúc", reward: { coins: 40 } },
  { id: "apple-hungry", group: "Táo rừng thông", icon: "🥵", name: "Ăn táo khi đói tới mức không chạy nổi", reward: { coins: 10 } },
  { id: "apple-bulk", group: "Táo rừng thông", icon: "💰", name: "Bán một lần 20 quả táo", reward: { coins: 50 } },
  { id: "invite-3people", group: "Bưu điện & Clubhouse", icon: "👥", name: "Có thư mời được 3 người cùng muốn đi", reward: { coins: 30 } },
  {
    id: "invite-tour",
    group: "Bưu điện & Clubhouse",
    icon: "🗺️",
    name: "Thư mời của bạn thành tour thật",
    reward: { coins: 100, title: "Người Khởi Xướng" },
  },
  {
    id: "club-full",
    group: "Bưu điện & Clubhouse",
    icon: "🎉",
    name: "Ghé Clubhouse lúc có từ 5 người trong thành phố",
    reward: { coins: 20 },
  },
  { id: "logs-night", group: "Nghỉ ngơi", icon: "🌙", name: "Ngồi bên lửa trại lúc đêm", reward: { coins: 10 } },
  { id: "apple-night", group: "Táo rừng thông", icon: "🔦", name: "Nhặt táo lúc đêm", reward: { coins: 10, apples: 2 } },
  { id: "red-light", group: "Đi nhờ", icon: "🚦", name: "Ngồi ô tô vượt đèn đỏ", reward: { coins: 10 } },
  { id: "tower-group", group: "Tham quan", icon: "👨‍👩‍👧", name: "Lên đài quan sát cùng lúc với 3 người khác", reward: { coins: 30 } },
  { id: "chase", group: "Ăn uống", icon: "🏃", name: "Để shipper đuổi theo giao hàng", reward: { coins: 10 } },
];

/** A milestone's pay: the first `base`, each further one about 1.5 times the last, to the nearest 5, at most 5000. */
const pay = (base: number, k: number) => Math.min(5000, Math.max(5, Math.round((base * Math.pow(1.5, k)) / 5) * 5));
/** Apples with it too: every third milestone from the third (2 a step up, at most 20: a backpack's worth). */
const applesFor = (k: number) => (k % 3 === 2 ? Math.min(20, (k + 1) * 2) : 0);

/** Every system quest: each counter's milestones in order, then the once-only ones. */
export const ACHIEVEMENTS: Achievement[] = [
  ...COUNTERS.flatMap((c) =>
    c.steps.map((n, k) => ({
      id: `${c.id}-${n}`,
      group: c.group,
      icon: c.icon,
      name: c.say.replace("{n}", n.toLocaleString("vi-VN")),
      counter: c.id,
      n,
      reward: {
        coins: pay(c.base, k),
        ...(applesFor(k) ? { apples: applesFor(k) } : {}),
        ...(c.faces?.[n] ? { face: c.faces[n] } : {}),
        ...(k === c.steps.length - 1 ? { title: c.title } : {}),
      },
    })),
  ),
  ...ONCE.map((o) => ({ ...o, counter: o.id, n: 1 })),
];

/** The system quest that gives a face (none: it's everyone's). */
export const achievementForFace = (face: FaceId) => ACHIEVEMENTS.find((a) => a.reward.face === face) ?? null;
/** A counter's milestones, in order (a once-only one: its one). */
export const milestonesOf = (counter: string) => ACHIEVEMENTS.filter((a) => a.counter === counter);
/** Every counter (the ladders' and the once-only ones), in the list's order. */
export const COUNTER_IDS = [...new Set(ACHIEVEMENTS.map((a) => a.counter))];
/** Counters where less is better (a time to get under): reached when the stat is at most the milestone. */
export const LOWER_IS_BETTER = new Set(["lapbest"]);
/** Whether a milestone's reached, with this stat. */
export const reached = (a: Achievement, stat: number | undefined) =>
  stat !== undefined && (LOWER_IS_BETTER.has(a.counter) ? stat > 0 && stat <= a.n : stat >= a.n);
