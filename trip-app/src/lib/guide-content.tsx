import type { ReactNode } from "react";

/** One guide topic: a title and numbered steps, plus optional notes. */
export type Topic = { icon: string; title: string; steps: ReactNode[]; notes?: ReactNode[] };
export type Section = { title: string; topics: Topic[] };

const B = ({ children }: { children: ReactNode }) => <b className="text-ink">{children}</b>;

const STATUS_NOTE = (
  <>
    Nhãn trên ảnh bìa: <B>🗓 Sắp diễn ra</B>, <B>🏍 Đang diễn ra</B>, <B>⏳ Chờ tổng kết</B> (đi xong, chờ admin chốt chi phí),{" "}
    <B>🏁 Đã kết thúc</B>.
  </>
);

const PLACES: Topic = {
  icon: "📍",
  title: "Những nơi đã ghé qua",
  steps: [
    <>
      Tab <B>Đã ghé qua</B>: các nơi nhóm đã tới, mới nhất ở trên; nơi cùng ngày hoặc cùng tour chung một khung.
    </>,
    <>
      <B>🗺 Bản đồ hành trình</B>: mọi nơi trên bản đồ, ghim có số là nơi ghé nhiều lần.
    </>,
    <>Album của nơi thuộc tour tự có ảnh khoảnh khắc của tour.</>,
    <>
      Người có tên ở nơi đó, người đi tour và admin đăng thêm ảnh bằng <B>📷 Thêm ảnh</B>, không cần duyệt.
    </>,
  ],
  notes: [
    <>
      Mỗi album nhận tối đa <B>100 ảnh</B> đăng thẳng, không tính ảnh khoảnh khắc.
    </>,
    <>Bạn có đi mà chưa thấy tên thì nhắn admin thêm vào.</>,
  ],
};

const FORMATION_VIEW: Topic = {
  icon: "🧭",
  title: "Xem đội hình",
  steps: [
    <>
      Vào tour, tab <B>Đội hình</B>: thứ tự xe khi chạy. Xe đầu là <B>🚩 Dẫn đoàn</B>, xe cuối là <B>🔚 Chốt đoàn</B>.
    </>,
    <>
      Cột <B>Xế</B> là người lái, <B>Ôm</B> là người ngồi sau; ô trống là đi một mình.
    </>,
  ],
  notes: [<>Thấy “Admin chưa xếp đội hình” thì danh sách đang tạm xếp theo tên.</>],
};

const MOMENTS_VIEW: Topic = {
  icon: "📸",
  title: "Xem khoảnh khắc",
  steps: [
    <>
      Tab <B>Khoảnh khắc</B>: bài trong 7 ngày gần nhất ở trên, ảnh cũ hơn xáo ngẫu nhiên bên dưới. Tìm theo nội dung, người đăng hoặc tour.
    </>,
    <>Link chia sẻ mở được không cần đăng nhập.</>,
  ],
};

/* ------------------------------ not logged in ------------------------------ */

export const VISITOR: Section[] = [
  {
    title: "Xem chuyến đi",
    topics: [
      {
        icon: "🏍️",
        title: "Xem các tour của nhóm",
        steps: [
          <>
            <B>Trang chủ</B> có các tour, mới nhất ở trên.
          </>,
        ],
        notes: [STATUS_NOTE, <>Chi phí và tổng kết chỉ hiện khi đã đăng nhập.</>],
      },
      {
        icon: "🙋",
        title: "Xin tham gia tour",
        steps: [
          <>
            Tour <B>🗓 Sắp diễn ra</B> có nút <B>🙋 Xin tham gia</B>: nhập tên và số điện thoại.
          </>,
          <>Admin sẽ liên hệ và duyệt; được duyệt thì bạn có tên trong tour (là khách).</>,
        ],
        notes: [<>Đã có tài khoản thì đăng nhập rồi mới xin.</>, <>Tour đang diễn ra hoặc đã đi xong thì không xin được nữa.</>],
      },
      {
        ...MOMENTS_VIEW,
        notes: [<>Đăng nhập để yêu thích và bình luận.</>],
      },
      FORMATION_VIEW,
      PLACES,
    ],
  },
  {
    title: "Tài khoản",
    topics: [
      {
        icon: "📝",
        title: "Đăng ký thành viên",
        steps: [<>Đăng ký xong phải chờ admin duyệt mới đăng nhập được.</>],
        notes: [
          <>Admin tạo tài khoản giúp thì đăng nhập bằng mật khẩu tạm admin gửi, lần đầu vào tự đặt mật khẩu riêng.</>,
          <>Từng đi tour với tư cách khách? Admin có thể ghép lịch sử tour và chi phí đó vào tài khoản mới.</>,
          <>Quên mật khẩu: nhờ admin đặt lại.</>,
        ],
      },
    ],
  },
];

/* --------------------------------- member --------------------------------- */

export const MEMBER: Section[] = [
  {
    title: "Tour",
    topics: [
      {
        icon: "🏍️",
        title: "Xem tour",
        steps: [
          <>
            Trong tour có 4 tab: <B>Khoảnh khắc</B>, <B>Đội hình</B>, <B>Chi phí</B>, <B>Tổng kết</B>.
          </>,
        ],
        notes: [
          STATUS_NOTE,
          <>
            Tour <B>🏁 Đã kết thúc</B>: chi phí đã chốt, không đổi được; khoảnh khắc vẫn đăng được.
          </>,
        ],
      },
      {
        icon: "🌦",
        title: "Xem thời tiết của tour",
        steps: [
          <>
            Tour sắp hoặc đang diễn ra có thẻ <B>🌦 Thời tiết</B>: dự báo từng ngày và gợi ý nên mang gì.
          </>,
        ],
        notes: [
          <>Dự báo có từ khoảng 2 tuần trước ngày đi, còn đổi nhiều; xem lại trước hôm đi.</>,
          <>Chưa thấy thẻ là admin chưa chọn vị trí.</>,
        ],
      },
      {
        icon: "📴",
        title: "Mất sóng giữa đường",
        steps: [
          <>
            Từ 2 ngày trước chuyến đi, mỗi lần mở app khi có mạng, app tự lưu vào máy: <B>danh sách người kèm nút gọi</B>, <B>đội hình</B>{" "}
            và thông tin tour.
          </>,
          <>
            Mất sóng, mở app sẽ hiện bản lưu đó: gọi <B>115 / 113 / 114</B>, gọi từng người, <B>✉️ Gửi SMS kèm vị trí</B> cho dẫn đoàn và
            admin (GPS vẫn chạy khi không có mạng).
          </>,
        ],
        notes: [<>Nhớ mở app ít nhất một lần khi còn mạng. Đăng xuất sẽ xoá bản lưu.</>],
      },
      {
        icon: "🙋",
        title: "Xin tham gia tour",
        steps: [
          <>
            Tour <B>🗓 Sắp diễn ra</B> chưa có bạn sẽ có nút <B>🙋 Xin tham gia</B>.
          </>,
          <>
            Theo dõi ở tab <B>Chờ duyệt</B>; bị từ chối thì lý do (nếu có) hiện ở đó.
          </>,
        ],
        notes: [
          <>
            Tour đã đi rồi thì dùng <B>Điểm danh</B> bên dưới.
          </>,
        ],
      },
      {
        icon: "🙋",
        title: "Điểm danh tour đã đi",
        steps: [
          <>
            Đã đi mà danh sách chưa có tên? Tour đang diễn ra hoặc đã xong, chưa có khoản chi, có nút <B>🙋 Điểm danh</B> cạnh nút{" "}
            <B>Chia sẻ</B>.
          </>,
          <>Gửi yêu cầu rồi chờ admin duyệt.</>,
        ],
        notes: [<>Tour đã có khoản chi thì không còn nút này; nhắn admin.</>],
      },
      {
        icon: "🗺️",
        title: "Cuối tuần này đi đâu?",
        steps: [
          <>
            Cuối tuần chưa có tour thì đầu <B>Trang chủ</B> hỏi <i>“cuối tuần này cậu muốn đi đâu?”</i>: trả lời nơi bạn muốn đi.
          </>,
          <>
            Đang gõ mà đã có người gợi ý nơi tương tự, app báo để bạn bấm <B>Đồng ý</B> đi cùng thay vì tạo gợi ý mới.
          </>,
          <>
            Danh sách <B>Mọi người muốn đi</B>: nơi nhiều người muốn nhất ở trên, bấm <B>Đồng ý</B> để đi cùng.
          </>,
          <>
            Có từ 2 gợi ý mà chưa biết chọn đâu? Bấm <B>🤔 Tôi phân vân</B> để quay vòng quay, rồi <B>Xác nhận đi</B> hoặc <B>Quay lại</B>.
          </>,
        ],
        notes: [
          <>Gợi ý được giữ sang tuần sau, tới khi admin tạo tour từ nó.</>,
          <>Câu trả lời kiểu “bận”, “ở nhà”, “không đi” sẽ không gửi được.</>,
        ],
      },
      FORMATION_VIEW,
      PLACES,
    ],
  },
  {
    title: "Khoảnh khắc",
    topics: [
      {
        icon: "📸",
        title: "Đăng khoảnh khắc",
        steps: [
          <>
            Vào tour bạn đi, tab <B>Khoảnh khắc</B> → <B>📸 Đăng khoảnh khắc</B>.
          </>,
          <>Tối đa 10 ảnh mỗi bài.</>,
        ],
        notes: [<>Chỉ người có tên trong tour mới đăng được.</>],
      },
      MOMENTS_VIEW,
      {
        icon: "❤️",
        title: "Yêu thích và bình luận",
        steps: [
          <>
            <B>♡ Yêu thích</B> không đếm số, chỉ để bạn đánh dấu.
          </>,
          <>Mọi trả lời nằm chung dưới bình luận gốc.</>,
          <>
            Bình luận của mình <B>sửa</B> được trong 5 phút đầu. Xoá bình luận gốc thì các trả lời cũng ẩn.
          </>,
        ],
      },
    ],
  },
  {
    title: "Chi phí",
    topics: [
      {
        icon: "💸",
        title: "Thêm khoản chi",
        steps: [
          <>
            Vào tour bạn đi, tab <B>Chi phí</B> → <B>+ Thêm</B>.
          </>,
          <>
            Chọn <B>chia đều tất cả</B> hoặc tự chọn người chịu; kèm ảnh hoá đơn nếu có.
          </>,
          <>
            Khoản chi <B>chờ admin duyệt</B> rồi mới vào tổng kết.
          </>,
        ],
      },
      {
        icon: "⏳",
        title: "Theo dõi những gì đang chờ duyệt",
        steps: [
          <>
            Tab <B>Chờ duyệt</B> gom yêu cầu tham gia tour và khoản chi bạn thêm mà chưa được duyệt.
          </>,
          <>
            Khoản <B>bị từ chối</B> nằm trên cùng kèm lý do; sửa rồi lưu là gửi duyệt lại.
          </>,
        ],
        notes: [<>Khoản đã duyệt chỉ admin sửa được; thấy sai thì báo admin.</>],
      },
      {
        icon: "🧾",
        title: "Xem tổng kết",
        steps: [
          <>
            Vào tour, tab <B>Tổng kết</B>: mỗi người đã trả tiền có một bảng ai cần chuyển cho họ bao nhiêu.
          </>,
          <>
            Số tiền là tạm tính tới khi admin chốt tour; khi đó mỗi bảng hiện <B>✓ Done</B>.
          </>,
          <>
            <B>🎨 Lấy prompt vẽ tổng kết (chibi)</B>: copy sẵn yêu cầu để AI (ChatGPT, Gemini…) vẽ tranh tổng kết ai chi, ai gửi ai bao
            nhiêu.
          </>,
        ],
      },
    ],
  },
  {
    title: "Thành viên và hồ sơ",
    topics: [
      {
        icon: "👥",
        title: "Danh sách thành viên",
        steps: [
          <>Ai sinh nhật trong tháng có 🎂 và được nhắc ở đầu.</>,
          <>
            Facebook chỉ có tên/ID thì app <B>copy</B> để bạn dán vào ô tìm của Facebook.
          </>,
        ],
      },
      {
        icon: "🙂",
        title: "Nhạc nền",
        steps: [
          <>
            <B>🎵 Nhạc nền</B> (mặc định tắt): bật và chỉnh âm lượng ở trang <B>Hồ sơ</B>.
          </>,
        ],
        notes: [<>Quên mật khẩu: nhờ admin đặt lại.</>],
      },
      {
        icon: "🔔",
        title: "Bật thông báo",
        steps: [
          <>
            Tab <B>Hồ sơ</B> → <B>🔔 Thông báo</B> → <B>Bật</B>.
          </>,
          <>
            Bạn được báo khi: có tour mới, <B>SOS</B> trong tour, được duyệt tham gia tour, khoản chi được duyệt hoặc từ chối, tour chốt
            tổng kết, có người bình luận bài của bạn, trả lời bình luận của bạn hoặc bình luận thêm vào bài bạn đã bình luận, có người cũng
            muốn đi nơi bạn gợi ý, sinh nhật đồng đội, và thứ 5 nếu cuối tuần chưa có tour.
          </>,
        ],
        notes: [
          <>
            <B>iPhone</B> (iOS 16.4+): phải cài app trước. Mở bằng Safari → <B>Chia sẻ</B> → <B>Thêm vào MH chính</B>, rồi mở app{" "}
            <B>Ride or Die</B> từ màn hình chính và bật thông báo.
          </>,
          <>Mỗi máy bật riêng.</>,
        ],
      },
      {
        icon: "🆘",
        title: "SOS khi gặp sự cố trên đường",
        steps: [
          <>
            Giữa thanh menu có nút đỏ <B>SOS</B>. Nút chỉ có tác dụng khi bạn đang trong một tour <B>🏍 Đang diễn ra</B>.
          </>,
          <>
            Chọn sự cố (<B>🔧 Sự cố xe</B>, <B>🤕 Ngã xe</B>, <B>🧭 Bị lạc</B>, <B>⛽ Hết xăng</B>), app tự lấy vị trí.
          </>,
          <>
            Bấm <B>🆘 Gửi SOS cho cả đoàn</B>: cả đoàn và admin nhận báo khẩn, kèm bản đồ và nút <B>🧭 Chỉ đường</B> tới chỗ bạn.
          </>,
          <>
            Người tới giúp bấm <B>🏍 Tôi đang tới</B>, bạn sẽ được báo. Xong thì bấm <B>✅ Đã ổn, kết thúc SOS</B>.
          </>,
        ],
        notes: [
          <>
            Mất sóng: bấm <B>✉️ Gửi SMS</B> (soạn sẵn kèm vị trí, gửi admin và dẫn đoàn) hoặc <B>📞 Gọi 115</B>.
          </>,
          <>
            Chỉ ai đã <B>bật thông báo</B> mới nhận được SOS. Máy chưa cài app hoặc chưa bật thông báo thì bấm nút SOS sẽ thấy hướng dẫn
            ngay.
          </>,
          <>
            SOS đang mở hiện ngay trong nút SOS (nhấp nháy kèm số). Admin không đi tour vẫn thấy nút để theo dõi, nhưng không báo sự cố
            được.
          </>,
        ],
      },
      {
        icon: "🎮",
        title: "Chơi game",
        steps: [
          <>
            <B>🎮</B> ở góc trên Trang chủ. Tab <B>Offline</B>: game chơi một mình. Tab <B>Online</B>: tạo phòng rồi gửi link hoặc mã 4 số;
            bạn bè nhập mã ở ô <B>Vào phòng của bạn bè</B>.
          </>,
          <>
            <B>⚔️ Song đấu Bốc Đầu</B> (2 người): cùng xe, cùng một con đường, ai ngã trước thì thua. Thiếu người thì chủ phòng thêm{" "}
            <B>🤖 Bot</B> (không lưu kết quả).
          </>,
          <>
            <B>🛞 Chuyền lốp</B> (2–12 người): trả lời đúng để chuyền lốp đi; lốp nổ trong tay ai thì người đó bị loại.
          </>,
          <>
            <B>🐺 Ma sói</B> (4–16 người, ngồi cùng nhau): app chia vai bí mật và dẫn từng đêm.
          </>,
          <>
            <B>🧩 Ghép Xế</B>: nối 2 xe giống nhau bằng đường gấp khúc tối đa 2 lần (đi được cả vòng ngoài bảng); 💡 gợi ý và 🔀 xáo bảng
            cộng 3 giây. <B>🌀 Chế độ hỗn loạn</B>: ghép xong mỗi cặp bảng tự xáo, có bảng xếp hạng riêng.
          </>,
          <>
            <B>⏫ Lên Đời</B>: 2048 bằng xe, 13 bậc từ Xe lăn tới 2 cẳng. Ra Harley 48 thì bảng mở thành 5 × 5; từ Z1000 trở lên, mỗi lần
            ghép được tặng thêm 1 xe bậc ngay dưới.
          </>,
          <>
            <B>⛰️ Vượt Đèo</B>, <B>🏍️ Bốc Đầu</B>, <B>🏕️ Thủ Đèo</B>: luật đầy đủ ở mục <B>📖 Cách chơi</B> trong từng game. Lần đầu hạ mỗi
            trùm Thủ Đèo (đã đăng nhập) được bá khí dùng trong Bốc Đầu.
          </>,
          <>
            Game online có mục <B>Luật chơi</B> ngay dưới thẻ game.
          </>,
        ],
        notes: [
          <>Bảng xếp hạng: Chuyền lốp và Song đấu hiện trong phòng chơi, các game offline có nút 🏆 ở góc trên.</>,
          <>Lâu không ai chơi thì máy chủ ngủ say; lần vào đầu chờ đánh thức trong giây lát.</>,
          <>
            <B>Mất mạng vẫn chơi được</B> các game offline (sau khi đã mở app ít nhất một lần lúc có mạng). Lúc đó kỷ lục và bá khí chỉ lưu
            trên máy.
          </>,
        ],
      },
      {
        icon: "🤖",
        title: "Hỏi ROD AI (trợ lý)",
        steps: [
          <>
            Nút <B>🤖</B> ở góc phải dưới mở <B>ROD AI</B>: hỏi cách dùng app, luật game, hoặc chuyện phượt.
          </>,
          <>
            Đã đăng nhập thì ROD biết <B>mọi tour của nhóm</B> (ngày, nơi, trạng thái, ai đi; hỏi kiểu “tour sắp tới là gì?”, “tour Mộc Châu
            có ai?”) và tiền nong của chính bạn: đã chi bao nhiêu, tour chưa kết thúc thì cần trả / được nhận bao nhiêu (tạm tính). Tour đã
            kết thúc là đã thanh toán xong. ROD không xem được tiền của người khác.
          </>,
          <>
            Mỗi ngày hỏi tối đa <B>20 câu</B> khi đã đăng nhập, <B>10 câu</B> khi chưa đăng nhập; hết lượt thì có nút{" "}
            <B>💬 Tham gia nhóm Zalo</B> để hỏi thẳng anh em.
          </>,
        ],
        notes: [<>ROD AI có thể trả lời sai: số tiền chính xác luôn xem ở tab Tổng kết của tour.</>],
      },
    ],
  },
];

/* ---------------------------------- admin ---------------------------------- */

export const ADMIN: Section[] = [
  {
    title: "Quản lý tour",
    topics: [
      {
        icon: "🆕",
        title: "Tạo tour",
        steps: [
          <>
            <B>Trang chủ</B> → <B>+ Tour</B>.
          </>,
          <>
            Bắt buộc: <B>ảnh bìa/poster</B>, tên tour, ngày. Bỏ trống mô tả thì app tự viết.
          </>,
          <>
            Chọn người đi, hoặc <B>sao chép từ tour trước</B>. Khách ngoài nhóm thì nhập tên (số điện thoại không bắt buộc).
          </>,
        ],
        notes: [
          <>
            Mỗi tour tự có một nơi trong <B>Đã ghé qua</B>, theo tên, ngày và người của tour.
          </>,
          <>Tạo được cả tour đã đi để lưu chuyến cũ.</>,
        ],
      },
      {
        icon: "🛠️",
        title: "Sửa hoặc xoá tour",
        steps: [
          <>
            Trong tour bấm <B>Sửa</B> để đổi thông tin, người đi, số điện thoại của khách.
          </>,
          <>
            Tour chưa có khoản chi: thêm người nhanh ngay ở <B>Trang chủ</B> bằng nút <B>+ Thêm người</B> dưới thẻ tour.
          </>,
          <>Xoá tour ở cuối trang sửa, cần nhập mật khẩu. Không hoàn tác được.</>,
        ],
        notes: [
          <>
            Tour đã chốt kết thúc và có khoản chi thì không sửa được nữa; muốn xoá, bấm <B>Xoá tour</B> trong trang tour.
          </>,
        ],
      },
      {
        icon: "🏍",
        title: "Xếp đội hình",
        steps: [
          <>
            Vào tour, tab <B>Đội hình</B>. Mỗi dòng một xe: bên trái là <B>xế</B>, ô bên phải là <B>người ôm</B>.
          </>,
          <>
            Giữ <B>≡</B> rồi kéo lên/xuống để đổi thứ tự. Xe đầu là <B>🚩 Dẫn đoàn</B>, xe cuối là <B>🔚 Chốt đoàn</B>.
          </>,
          <>
            Kéo một tên thả vào <B>ô trống bên phải</B> của xe khác để ngồi sau (hoặc chạm tên rồi chạm ô trống). Bấm <B>✕</B> để tách ra đi
            riêng.
          </>,
        ],
        notes: [<>Người mới thêm vào tour nằm cuối, đi một mình. Tour đã kết thúc vẫn sửa đội hình được.</>],
      },
      {
        icon: "🌦",
        title: "Chọn vị trí xem thời tiết",
        steps: [
          <>
            Vào tour sắp diễn ra → <B>🌦 Chọn vị trí để mọi người xem dự báo thời tiết</B>.
          </>,
          <>
            App tìm theo địa điểm tour; chưa đúng thì sửa chữ rồi <B>Tìm</B>, bấm <B>xem trên bản đồ</B> để kiểm tra, rồi <B>Chọn</B>.
          </>,
        ],
        notes: [<>Nên chọn xã hoặc điểm cụ thể trên núi: có thể lạnh hơn thành phố cả chục độ.</>],
      },
      {
        icon: "🗺️",
        title: "Tạo tour từ gợi ý cuối tuần",
        steps: [
          <>
            Ở danh sách <B>Mọi người muốn đi</B> trên Trang chủ, bấm <B>+ Tour</B> ở một gợi ý: form điền sẵn tên, địa điểm, thứ 7 – chủ
            nhật này và những người đã đồng ý.
          </>,
          <>Thêm ảnh bìa rồi lưu. Gợi ý đó sẽ ẩn đi.</>,
        ],
      },
      {
        icon: "🎨",
        title: "Tạo poster và thư mời bằng AI",
        steps: [
          <>
            Vào tour → <B>🎨 Lấy prompt tạo poster</B>: app soạn sẵn yêu cầu cho AI, gồm thông tin tour và <B>đội hình</B>, vẽ mọi người
            dạng người que có tên trên đầu.
          </>,
          <>
            Hoặc <B>💌 Lấy prompt tạo thư mời</B>: chọn <B>Mời cá nhân</B> (nhập tên) hoặc <B>Mời nhóm</B> (tên nhóm, thêm tên từng người
            cách nhau dấu phẩy) → <B>Lấy prompt</B>.
          </>,
          <>Prompt được copy sẵn: dán vào ChatGPT, Gemini… để AI vẽ.</>,
        ],
        notes: [
          <>Xếp đội hình trước để poster vẽ đúng thứ tự xe.</>,
          <>
            Hoặc bấm <B>🖼️ Vẽ poster bằng AI (Cloudflare)</B> để app tự vẽ luôn, miễn phí: AI vẽ phong cảnh nơi đến với đoàn xe nhỏ, app tự
            viết chữ lên (logo, tên tour, ngày, địa điểm, đội hình) nên chữ luôn đúng chính tả; <B>🏷️ Đặt làm ảnh bìa tour</B> được luôn.
            Tối đa khoảng 20 ảnh mỗi ngày.
          </>,
        ],
      },
      {
        icon: "🙋",
        title: "Duyệt người xin tham gia",
        steps: [
          <>
            Tab <B>Duyệt</B> → <B>Muốn đi / Bổ sung</B>: người xin đi tour sắp tới (nhãn <B>Muốn đi</B>) và người điểm danh tour đã đi (nhãn{" "}
            <B>Bổ sung</B>).
          </>,
          <>
            Người chưa có tài khoản hiện <B>Khách mới</B> kèm số điện thoại để liên hệ.
          </>,
          <>
            <B>Duyệt</B> để thêm vào tour (người ngoài nhóm thành khách), hoặc <B>Từ chối</B> kèm lý do nếu muốn.
          </>,
        ],
        notes: [<>Trùng số với khách cũ thì app dùng lại khách đó, không tạo trùng.</>],
      },
      {
        icon: "🏁",
        title: "Xác nhận tour đã kết thúc",
        steps: [
          <>Duyệt hoặc từ chối hết khoản chi đang chờ của tour.</>,
          <>
            Vào tour → <B>🏁 Xác nhận đã kết thúc</B>, nhập mật khẩu.
          </>,
          <>
            Từ đó chi phí, người đi và thông tin tour bị khoá; tổng kết hiện <B>✓ Done</B>. Đội hình vẫn sửa được, khoảnh khắc vẫn đăng
            được.
          </>,
        ],
        notes: [
          <>Không mở lại được sau khi xác nhận.</>,
          <>
            Riêng tour <B>không có khoản chi</B> vẫn sửa được để thêm người còn thiếu.
          </>,
        ],
      },
    ],
  },
  {
    title: "Đã ghé qua",
    topics: [
      {
        icon: "📍",
        title: "Thêm và sửa nơi đã ghé qua",
        steps: [
          <>
            Tab <B>Đã ghé qua</B> → <B>+ Thêm</B>: tên, ngày, link Google Maps (không bắt buộc), người đã ghé và tên khách.
          </>,
          <>
            Dán link xong app tự lấy <B>📍 Vị trí trên bản đồ</B> (bấm <B>xem</B> để kiểm tra). Không có link hoặc app không đọc được thì
            bấm <B>Chọn</B> và tìm theo tên.
          </>,
          <>
            <B>Tour liên kết</B>: chọn tour để album có ảnh khoảnh khắc của tour; một tour có thể có nhiều nơi.
          </>,
        ],
        notes: [
          <>
            Nơi chưa có vị trí được liệt kê dưới trang <B>🗺 Bản đồ</B> (chỉ admin thấy) để bổ sung.
          </>,
          <>Nơi tự tạo cùng tour sẽ theo tên, ngày, người của tour cho tới khi bạn sửa tay.</>,
          <>Xoá tour thì nơi tự tạo cùng tour cũng ẩn; nơi đã sửa tay thì ở lại, chỉ mất liên kết.</>,
        ],
      },
      {
        icon: "🔗",
        title: "Tour và địa điểm",
        steps: [
          <>
            Trang tour có khung <B>📍 Các điểm đã ghé</B>: danh sách điểm, <B>📷 Xem album tour</B>, và <B>+ Thêm điểm</B> (gắn sẵn tour và
            người đi).
          </>,
          <>
            Nơi chưa có tour có nút <B>+ Tạo tour</B>: form điền sẵn tên, ngày, người; không chọn ảnh bìa thì dùng logo.
          </>,
        ],
        notes: [
          <>
            Tour tạo từ nơi cũ chưa chốt kết thúc, nên ai đi mà chưa có tên vẫn <B>Điểm danh</B> được.
          </>,
        ],
      },
    ],
  },
  {
    title: "Chi phí",
    topics: [
      {
        icon: "✅",
        title: "Duyệt khoản chi",
        steps: [
          <>
            Tab <B>Duyệt</B> → <B>Chi phí</B>: khoản chi đang chờ của mọi tour.
          </>,
          <>
            Mỗi khoản có <B>Duyệt</B>, <B>Từ chối vì…</B> (bắt buộc ghi lý do), <B>Xoá</B>. Khoản bị từ chối trả về người tạo để sửa.
          </>,
        ],
      },
      {
        icon: "💸",
        title: "Thêm và sửa khoản chi",
        steps: [
          <>
            Vào tour, tab <B>Chi phí</B> → <B>+ Thêm</B>. Khoản admin thêm được <B>duyệt ngay</B>.
          </>,
          <>Admin sửa, xoá được khoản đã duyệt; khoản bị từ chối thì xoá được.</>,
        ],
      },
    ],
  },
  {
    title: "Thành viên",
    topics: [
      {
        icon: "📋",
        title: "Duyệt đăng ký mới",
        steps: [
          <>
            Tab <B>Duyệt</B> → <B>Đăng ký thành viên mới</B> → <B>Duyệt</B> hoặc <B>Từ chối</B>.
          </>,
          <>
            Số điện thoại trùng khách cũ thì app gợi ý <B>Duyệt và ghép khách</B>.
          </>,
        ],
      },
      {
        icon: "➕",
        title: "Thêm thành viên",
        steps: [
          <>
            Tab <B>Thành viên</B> → <B>+ Thêm</B>, nhập tên và số điện thoại.
          </>,
          <>
            Mật khẩu tạm <B>chỉ hiện một lần</B>: gửi ngay cho người đó. Lần đầu đăng nhập họ tự hoàn thiện hồ sơ.
          </>,
        ],
      },
      {
        icon: "⚙️",
        title: "Quản lý một thành viên",
        steps: [
          <>
            Mở hồ sơ trong tab <B>Thành viên</B>: <B>đặt lại mật khẩu</B> (chỉ hiện một lần), <B>cấp quyền admin</B>, sửa{" "}
            <B>Tham gia Ride or Die từ</B>.
          </>,
          <>
            <B>Xoá thành viên</B> cần nhập mật khẩu của bạn.
          </>,
        ],
        notes: [<>Chỉ chủ nhóm gỡ được quyền admin.</>],
      },
      {
        icon: "🔗",
        title: "Ghép khách vào tài khoản thật",
        steps: [
          <>
            Người từng đi với tư cách khách nay có tài khoản: mở hồ sơ → <B>Ghép khách vào tài khoản này</B>. Khách trùng số điện thoại tô
            đỏ ở đầu.
          </>,
          <>Xem trước tour và khoản chi sẽ chuyển sang, nhập mật khẩu để ghép.</>,
        ],
      },
      {
        icon: "✂️",
        title: "Tách khách đã ghép",
        steps: [
          <>
            Mở hồ sơ, mục <B>Khách đã ghép vào tài khoản này</B> → <B>Tách</B>, xem lại rồi nhập mật khẩu.
          </>,
        ],
        notes: [<>Phần đã sửa sau khi ghép được giữ nguyên; app báo trước.</>],
      },
    ],
  },
  {
    title: "Khác",
    topics: [
      {
        icon: "🔔",
        title: "Thông báo cho admin",
        steps: [
          <>
            Ngoài thông báo chung, admin còn được báo khi có <B>đăng ký mới</B>, <B>khoản chi chờ duyệt</B>, <B>người xin tham gia tour</B>.
            Bấm thông báo để mở đúng mục trong <B>Duyệt</B>.
          </>,
        ],
      },
      {
        icon: "🧹",
        title: "Xoá khoảnh khắc không phù hợp",
        steps: [
          <>
            Admin xoá được bài bất kỳ (<B>⋯</B> → <B>Xoá</B>), nhưng chỉ người đăng sửa được bài. Bình luận thì chỉ người viết tự xoá.
          </>,
        ],
      },
      {
        icon: "↻",
        title: "Làm mới dữ liệu",
        steps: [
          <>
            Sửa trong app thì hiện ngay. Sửa tay trong Google Sheet thì app cập nhật sau tối đa <B>5 phút</B>.
          </>,
          <>
            Muốn thấy ngay: tab <B>Duyệt</B> → <B>↻ Làm mới dữ liệu</B>.
          </>,
        ],
        notes: [<>Đừng bấm liên tục: Google giới hạn số lần đọc mỗi phút.</>],
      },
      {
        icon: "💾",
        title: "Sao lưu dữ liệu",
        steps: [
          <>
            App tự sao lưu mỗi sáng, giữ <B>3 bản mới nhất</B>. Đầu tab <B>Duyệt</B> hiện giờ sao lưu gần nhất.
          </>,
          <>
            Trước khi sửa nhiều thứ, bấm <B>Sao lưu ngay</B>.
          </>,
        ],
        notes: [<>Cần lấy lại dữ liệu cũ thì nhờ người quản lý kỹ thuật khôi phục.</>],
      },
    ],
  },
];

/** Things every logged-in user does; admins get these after their own sections. */
const MEMBER_ONLY = new Set([
  "Theo dõi những gì đang chờ duyệt", // admins have no "Chờ duyệt" tab: their entries are approved at once
  "Thêm khoản chi",
  "Xin tham gia tour", // admins add themselves when editing the tour
  "Điểm danh tour đã đi",
]);
export const MEMBER_FOR_ADMIN = MEMBER.map((s) => ({
  ...s,
  topics: s.topics.filter((t) => !MEMBER_ONLY.has(t.title)),
})).filter((s) => s.topics.length > 0);
