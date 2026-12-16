/**
 * Prompts to paste into an image AI (ChatGPT, Gemini…): a tour poster (with the riding
 * formation) and an invitation for one person. Biker style; people are simple stick
 * figures (no faces) with their name above the head.
 */
export type PromptTour = { name: string; dates: string; location: string; tag: string; description: string };
export type PromptBike = { rider: string; pillion?: string };

const STYLE = [
  "Phong cách biker / motorcycle club: bụi đường, kim loại, khói pô, ánh hoàng hôn.",
  "Người vẽ dạng NGƯỜI QUE đơn giản (stick figure): đầu tròn trơn, thân và tay chân bằng nét, KHÔNG vẽ mặt, mắt, mũi, miệng hay chi tiết khuôn mặt; có thể đội mũ bảo hiểm đơn giản.",
  "Tông màu tối, điểm nhấn cam lửa và vàng đồng; ánh sáng điện ảnh như poster phim hành động.",
  "Chữ tiêu đề kiểu stencil / grunge mạnh mẽ. Toàn bộ chữ viết đúng tiếng Việt có dấu, không sai chính tả, không thêm chữ lạ.",
];

const infoLines = (t: PromptTour) =>
  [
    `- Tiêu đề lớn: "${t.name}"`,
    `- Thời gian: ${t.dates}`,
    t.location && `- Địa điểm: ${t.location}`,
    t.tag && `- Hashtag: #${t.tag}`,
  ].filter(Boolean) as string[];

const scenery = (t: PromptTour) =>
  t.location ? `Bối cảnh: cung đường đèo và phong cảnh đặc trưng của ${t.location}.` : "Bối cảnh: cung đường đèo núi hùng vĩ.";

/** Poster: tour info + description + formation (lead first, sweep last). */
export function posterPrompt(t: PromptTour, bikes: PromptBike[]) {
  const people = bikes.reduce((n, b) => n + (b.pillion ? 2 : 1), 0);
  const rows = bikes.map((b, i) => {
    const role = i === 0 ? "🚩 Dẫn đoàn — " : i === bikes.length - 1 && bikes.length > 1 ? "🔚 Chốt đoàn — " : "";
    return `${i + 1}. ${role}${b.pillion ? `${b.rider} lái, ${b.pillion} ngồi sau` : `${b.rider} lái một mình`}`;
  });
  return [
    `Hãy tạo một poster dọc (tỉ lệ 4:5) cho chuyến đi xe máy của nhóm biker "Ride or Die".`,
    "",
    "PHONG CÁCH",
    ...STYLE.map((s) => `- ${s}`),
    `- ${scenery(t)}`,
    "",
    "CHỮ TRÊN POSTER (giữ nguyên nội dung)",
    ...infoLines(t),
    `- Khẩu hiệu nhỏ: "Ride or Die — không ai bị bỏ lại phía sau"`,
    "",
    `ĐỘI HÌNH: ${bikes.length} xe, ${people} người. Vẽ đoàn xe chạy theo đúng thứ tự từ đầu đến cuối đoàn:`,
    ...rows,
    "",
    "YÊU CẦU VỀ NGƯỜI",
    "- Mỗi người là một người que ngồi trên xe máy, đúng vị trí lái hoặc ngồi sau như danh sách. Xe máy cũng vẽ đơn giản.",
    "- TÊN của từng người hiển thị rõ ngay phía trên đầu họ, dạng nhãn nhỏ dễ đọc, đúng chính tả.",
    "- Xe dẫn đoàn cắm một lá cờ nhỏ; xe chốt đoàn đi cuối cùng.",
    "- Không vẽ thêm người nào ngoài danh sách trên.",
    "",
    "TINH THẦN CHUYẾN ĐI (lấy cảm hứng, không chép nguyên văn lên poster):",
    t.description,
  ].join("\n");
}

/** Who the invitation is for: one person, or a group (optionally naming its members). */
export type Invitee = { kind: "person"; name: string } | { kind: "group"; name: string; members: string[] };

/** "An, Bình, Chi" → ["An", "Bình", "Chi"] (trimmed, no blanks or repeats). */
export function splitNames(raw: string) {
  const seen = new Set<string>();
  return raw
    .split(/[,;\n]+/)
    .map((n) => n.trim().replace(/\s+/g, " "))
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));
}

/** Invitation: tour info + description, no formation. */
export function invitationPrompt(t: PromptTour, who: Invitee) {
  const group = who.kind === "group";
  const target = group ? `nhóm "${who.name}"` : `"${who.name}"`;
  const characters = !group
    ? [`- Một người que (không vẽ mặt) đứng bên chiếc mô tô, TÊN "${who.name}" hiển thị rõ ngay phía trên đầu, đúng chính tả.`]
    : who.members.length > 0
      ? [
          `- ${who.members.length} người que (không vẽ mặt) đứng cạnh các chiếc mô tô, mỗi người có TÊN hiển thị rõ ngay phía trên đầu, đúng chính tả:`,
          ...who.members.map((m, i) => `  ${i + 1}. ${m}`),
          `- Tên nhóm "${who.name}" hiển thị như một băng rôn phía trên cả nhóm.`,
          "- Không vẽ thêm người nào ngoài danh sách trên.",
        ]
      : [
          "- Một nhóm vài người que (không vẽ mặt) đứng cạnh các chiếc mô tô, khoác vai nhau.",
          `- TÊN NHÓM "${who.name}" hiển thị rõ như một băng rôn ngay phía trên đầu cả nhóm, đúng chính tả.`,
        ];
  return [
    `Hãy tạo một tấm thư mời dọc (tỉ lệ 4:5) mời ${target} cùng tham gia chuyến đi xe máy của nhóm biker "Ride or Die".`,
    "",
    "PHONG CÁCH",
    ...STYLE.map((s) => `- ${s}`),
    "- Thiết kế như một tấm vé thông hành / thiệp da thuộc có đinh tán và viền kim loại.",
    `- ${scenery(t)}`,
    "",
    group ? "NHÂN VẬT" : "NHÂN VẬT CHÍNH",
    ...characters,
    "",
    "CHỮ TRÊN THƯ MỜI (giữ nguyên nội dung)",
    `- Dòng lớn: "THƯ MỜI"`,
    group ? `- "Thân mời các anh em ${who.name}"` : `- "Thân mời ${who.name}"`,
    `- "cùng Ride or Die lên đường"`,
    ...infoLines(t),
    `- Một lời mời ngắn (tối đa 2 câu), giọng biker ngầu và thân thiện${group ? ", gửi tới cả nhóm" : ""}, viết dựa trên phần mô tả bên dưới.`,
    `- Ký tên cuối thư: "Ride or Die Crew"`,
    "",
    "MÔ TẢ CHUYẾN ĐI (để viết lời mời, không chép nguyên văn):",
    t.description,
  ].join("\n");
}

/** The cost summary, as the image AI is to draw it. Amounts already written out ("1.250.000đ"). */
export type PromptCosts = {
  tour: string;
  dates: string;
  total: string;
  people: number;
  /** each approved expense: what, how much, who paid, for whom ("cả đoàn" or names), per person */
  items: { title: string; amount: string; payer: string; forWhom: string; count: number; each: string }[];
  /** each payer: how much they spent */
  spent: { name: string; amount: string }[];
  /** who sends whom how much */
  transfers: { from: string; to: string; amount: string }[];
};

/** Cost summary: a simple, clear chibi infographic of who spent what, for how many, and who sends whom how much. */
export function costsPrompt(c: PromptCosts) {
  return [
    `Hãy vẽ một infographic dọc (tỉ lệ 4:5 hoặc dài hơn nếu cần) TỔNG KẾT CHI PHÍ chuyến đi xe máy "${c.tour}" của nhóm biker "Ride or Die".`,
    "",
    "PHONG CÁCH",
    "- Đơn giản, trực quan, dễ đọc như một bảng tổng kết vui: nền sáng sạch, bố cục chia khối rõ ràng, nhiều khoảng trống.",
    "- Nhân vật dạng CHIBI dễ thương (đầu to, thân nhỏ, nét tròn, màu phẳng), mặc áo khoác biker, có thể đội mũ bảo hiểm. Không cần giống người thật.",
    "- Mọi nhân vật PHI GIỚI TÍNH: không thể hiện nam hay nữ (không râu, không son môi, không trang điểm, không váy, không dáng người theo giới), kiểu tóc ngắn trung tính hoặc che trong mũ bảo hiểm; phân biệt từng người bằng màu áo, màu mũ và TÊN trên đầu, không đoán giới tính từ tên.",
    "- Mỗi người là một chibi riêng với TÊN hiển thị rõ ngay phía trên đầu, đúng chính tả; cùng một người thì giữ cùng một kiểu chibi ở mọi chỗ.",
    "- Dùng icon nhỏ minh hoạ từng khoản (xăng ⛽, ăn uống 🍜, nhà nghỉ 🏨, vé, cà phê…) theo tên khoản.",
    "- Số tiền viết to, đậm, đúng từng chữ số như bên dưới. Toàn bộ chữ đúng tiếng Việt có dấu, không sai chính tả, không thêm chữ hay số nào khác.",
    "",
    "PHẦN ĐẦU",
    `- Tiêu đề: "TỔNG KẾT CHI PHÍ"`,
    `- Tên chuyến: "${c.tour}"${c.dates ? ` · ${c.dates}` : ""}`,
    `- Tổng chi: ${c.total} · ${c.people} người`,
    "",
    "PHẦN 1: TỪNG KHOẢN CHI (mỗi khoản một dòng/thẻ nhỏ: chibi người trả đang cầm tiền, icon khoản chi, số tiền, chi cho bao nhiêu người)",
    ...c.items.map(
      (it, i) => `${i + 1}. ${it.title}: ${it.amount}, ${it.payer} trả, chia cho ${it.forWhom} (${it.count} người, mỗi người ${it.each})`,
    ),
    "",
    "PHẦN 2: AI ĐÃ CHI BAO NHIÊU (chibi từng người đứng cạnh cột tiền cao thấp theo số tiền)",
    ...c.spent.map((p) => `- ${p.name}: đã chi ${p.amount}`),
    "",
    "PHẦN 3: AI GỬI AI BAO NHIÊU (quan trọng nhất, vẽ to nhất: mỗi dòng là chibi người gửi → mũi tên có ghi số tiền → chibi người nhận)",
    "(Hai người có khoản chi qua lại với nhau đã được bù trừ thành một lần gửi duy nhất; vẽ đúng các dòng sau, không tự tính lại.)",
    ...(c.transfers.length ? c.transfers.map((t) => `- ${t.from} → ${t.to}: ${t.amount}`) : ["- Không ai phải gửi tiền cho ai."]),
    "",
    "- Không vẽ thêm người, khoản chi hay số tiền nào ngoài danh sách trên.",
    `- Cuối tranh một dòng nhỏ: "Ride or Die cảm ơn đã tham gia"`,
  ].join("\n");
}

/**
 * The poster's picture, for the image AI (in English, which it follows best): the scene and the ride only, no words
 * and no names (the app writes those over it, spelled right). Nothing about who is in it leaves the app.
 */
export function posterArtPrompt(location: string, bikes: number, people: number) {
  const n = Math.max(1, Math.min(bikes, 8));
  const where = location ? `${location}, Vietnam` : "the mountains of northern Vietnam";
  return [
    `A breathtaking wide landscape illustration of ${where} at golden sunset: the scenery is the main subject and fills most of the picture,`,
    "layered mountains and valleys, terraced fields or pine forests, clouds drifting over the peaks, a dramatic glowing sky.",
    `A winding mountain road climbs through the middle of the scenery, and on it, right at the centre of the image (half way down),`,
    `a small line of ${n} motorbikes (${people} riders) rides together, seen from a distance: the riders are tiny, no more than a tenth of the image.`,
    "Riders as small cute chibi bikers in leather jackets and helmets with visors down, gender neutral.",
    "Flat colors, clean simple illustration, warm orange and deep blue tones, cinematic light, vertical composition.",
    "Keep the top third calm (open sky) and the bottom third calm (a quiet valley, grass or flowers in the foreground, no riders there), for text to be added later.",
    "Absolutely no text, no letters, no words, no logos, no signs, no watermark.",
  ].join(" ");
}
