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
      Tab <B>Đã ghé qua</B>: các nơi nhóm đã tới, mới nhất ở trên. Nơi cùng ngày hoặc cùng tour nằm chung một khung, kèm những người đã đi.
    </>,
    <>
      Bấm <B>🗺 Bản đồ hành trình</B> ở đầu trang để xem mọi nơi trên bản đồ. Bấm ghim để xem tên, ngày và mở album; ghim có số là nơi ghé
      nhiều lần.
    </>,
    <>
      Dưới mỗi nơi: <B>Google Maps ↗</B> mở bản đồ, <B>Xem tour</B> mở tour của chuyến đó, <B>📷 Album</B> xem ảnh (ai cũng xem được).
    </>,
    <>Album của nơi thuộc tour tự có ảnh khoảnh khắc của tour.</>,
    <>
      Người có tên ở nơi đó, người đi tour và admin bấm <B>📷 Thêm ảnh</B> để đăng thêm (chọn nhiều ảnh, lên ngay không cần duyệt). Ảnh mình
      đăng có dấu <B>×</B> để xoá; ảnh khoảnh khắc thì xoá trong bài khoảnh khắc.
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
      Tab <B>Khoảnh khắc</B> có ảnh của mọi tour: khoảnh khắc đăng trong 7 ngày gần nhất luôn ở trên cùng (mới nhất trước), phía dưới là ảnh
      cũ hơn xáo ngẫu nhiên; cuộn xuống để tải thêm. Tìm theo nội dung, người đăng, tên tour hoặc chọn tag tour.
    </>,
    <>Bấm ảnh để xem toàn màn hình, vuốt để chuyển ảnh.</>,
    <>Mỗi bài hiện sẵn 2 bình luận mới nhất. Bấm vào chữ hoặc giờ đăng để mở bài và đọc hết bình luận.</>,
    <>
      Bấm <B>Chia sẻ</B> để gửi link qua Zalo, Messenger…; người nhận xem được ngay, không cần đăng nhập.
    </>,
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
            Tab <B>Trang chủ</B> có các tour, mới nhất ở trên.
          </>,
          <>Bấm một tour để xem ảnh bìa, lịch trình, người đi, khoảnh khắc và đội hình.</>,
        ],
        notes: [STATUS_NOTE, <>Chi phí và tổng kết chỉ hiện khi đã đăng nhập.</>],
      },
      {
        icon: "🙋",
        title: "Xin tham gia tour",
        steps: [
          <>
            Tour <B>🗓 Sắp diễn ra</B> có nút <B>🙋 Xin tham gia</B> (ở Trang chủ và trong trang tour).
          </>,
          <>
            Nhập <B>tên</B> và <B>số điện thoại</B> rồi gửi.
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
        steps: [
          <>
            Bấm <B>Đăng nhập</B> ở thanh dưới → <B>Đăng ký</B>.
          </>,
          <>Điền tên, số điện thoại, ngày sinh, ảnh đại diện và mật khẩu (ít nhất 6 ký tự).</>,
          <>Chờ admin duyệt rồi mới đăng nhập được.</>,
        ],
        notes: [<>Từng đi tour với tư cách khách? Admin có thể ghép lịch sử tour và chi phí đó vào tài khoản mới.</>],
      },
      {
        icon: "🔑",
        title: "Đăng nhập",
        steps: [
          <>
            Bấm <B>Đăng nhập</B>, nhập số điện thoại và mật khẩu (admin tạo tài khoản giúp thì dùng mật khẩu tạm admin gửi).
          </>,
          <>Lần đầu đăng nhập: thêm ảnh đại diện, kiểm tra thông tin và đặt mật khẩu riêng.</>,
        ],
        notes: [<>Quên mật khẩu: nhờ admin đặt lại.</>],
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
            Tab <B>Trang chủ</B> có các tour; bấm một tour để xem chi tiết.
          </>,
          <>
            Trong tour có 4 tab: <B>Khoảnh khắc</B>, <B>Đội hình</B>, <B>Chi phí</B>, <B>Tổng kết</B>.
          </>,
          <>
            Tour có bạn ghi <B>“Bạn và N người khác tham gia”</B>. Bấm avatar để xem hồ sơ người đó.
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
            Tour sắp hoặc đang diễn ra có thẻ <B>🌦 Thời tiết</B> dưới phần giới thiệu: mỗi ngày một ô, nhiệt độ thấp – cao và khả năng mưa.
          </>,
          <>Bên dưới gợi ý nên mang gì: áo mưa, áo ấm, cẩn thận sương mù, gió mạnh.</>,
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
            Tour <B>🗓 Sắp diễn ra</B> chưa có bạn sẽ có nút <B>🙋 Xin tham gia</B> (ở Trang chủ và trong trang tour). Bấm là gửi.
          </>,
          <>
            Theo dõi ở tab <B>Chờ duyệt</B>; đổi ý thì bấm <B>Huỷ</B>. Bị từ chối thì lý do (nếu có) hiện ở đó.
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
          <>
            Bấm <B>Gửi yêu cầu</B>, chờ admin duyệt. Đổi ý thì bấm <B>Huỷ</B>.
          </>,
        ],
        notes: [<>Tour đã có khoản chi thì không còn nút này; nhắn admin.</>],
      },
      {
        icon: "🗺️",
        title: "Cuối tuần này đi đâu?",
        steps: [
          <>
            Cuối tuần chưa có tour thì đầu <B>Trang chủ</B> hỏi <i>“cuối tuần này cậu muốn đi đâu?”</i>. Bấm <B>Trả lời</B>, gõ nơi muốn đi,
            bấm <B>Gửi</B>.
          </>,
          <>
            Đang gõ mà đã có người gợi ý nơi tương tự, app báo để bạn bấm <B>Đồng ý</B> đi cùng thay vì tạo gợi ý mới.
          </>,
          <>
            Danh sách <B>Mọi người muốn đi</B>: nơi nhiều người muốn nhất ở trên. Bấm <B>Đồng ý</B> để thêm tên mình, bấm lại để rút.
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
          <>
            Chọn tối đa 10 ảnh, viết vài dòng nếu muốn, chờ ảnh tải xong rồi bấm <B>Đăng</B>.
          </>,
        ],
        notes: [<>Chỉ người có tên trong tour mới đăng được.</>],
      },
      {
        icon: "✏️",
        title: "Sửa hoặc xoá khoảnh khắc của bạn",
        steps: [
          <>
            Bấm <B>⋯</B> ở góc bài → <B>Sửa</B> (đổi chữ, thêm bớt ảnh) hoặc <B>Xoá</B>.
          </>,
        ],
      },
      MOMENTS_VIEW,
      {
        icon: "❤️",
        title: "Yêu thích và bình luận",
        steps: [
          <>
            Bấm <B>♡ Yêu thích</B>: tim <B>đỏ</B> là đã thích, bấm lại để bỏ. Không đếm số, chỉ để bạn đánh dấu.
          </>,
          <>
            Bấm <B>💬 Bình luận</B> để mở bài, viết ở ô cuối rồi bấm <B>Gửi</B>.
          </>,
          <>
            Bấm <B>Trả lời</B> dưới một bình luận để trả lời; mọi trả lời nằm chung dưới bình luận gốc.
          </>,
          <>
            Bình luận của mình: <B>Sửa</B> được trong 5 phút đầu, <B>Xoá</B> lúc nào cũng được. Xoá bình luận gốc thì các trả lời cũng ẩn.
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
            Nhập nội dung, số tiền, ngày, người trả; chọn <B>chia đều tất cả</B> hoặc tự chọn người chịu. Có thể kèm ảnh hoá đơn.
          </>,
          <>
            Lưu lại. Khoản chi <B>chờ admin duyệt</B> rồi mới vào tổng kết.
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
            Khoản <B>bị từ chối</B> nằm trên cùng kèm lý do (số đỏ trên tab). Bấm <B>Sửa</B> rồi lưu để gửi duyệt lại, hoặc <B>Xoá</B>.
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
            Cuối tab có nút <B>🎨 Lấy prompt vẽ tổng kết (chibi)</B>: app soạn sẵn yêu cầu cho AI (ChatGPT, Gemini…) vẽ một tranh tổng kết
            dạng chibi: từng khoản chi, ai đã chi bao nhiêu, ai gửi ai bao nhiêu (hai người chi qua lại cho nhau được gộp thành một lần
            gửi). Prompt được copy sẵn, dán vào AI là xong.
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
          <>
            Tab <B>Thành viên</B> có cả nhóm và ô tìm kiếm. Ai sinh nhật trong tháng có 🎂 và được nhắc ở đầu.
          </>,
          <>Bấm một người để xem số điện thoại, ngày sinh, mạng xã hội.</>,
          <>
            Bấm biểu tượng TikTok, Instagram, X, Facebook để mở trang của họ. Facebook chỉ có tên/ID thì app <B>copy</B> để bạn dán vào ô
            tìm của Facebook.
          </>,
        ],
      },
      {
        icon: "🙂",
        title: "Hồ sơ của bạn",
        steps: [
          <>
            Tab <B>Hồ sơ</B> → <B>Sửa thông tin cá nhân</B>: ảnh, tên, ngày sinh, mạng xã hội.
          </>,
          <>
            <B>Đổi mật khẩu</B> và <B>Đăng xuất</B> cũng ở trang Hồ sơ.
          </>,
          <>
            <B>🎵 Nhạc nền</B> (mặc định tắt): bật và chỉnh âm lượng ở trang <B>Hồ sơ</B>. Nhạc bắt đầu sau lần chạm tiếp theo.
          </>,
        ],
        notes: [<>Quên mật khẩu: nhờ admin đặt lại.</>],
      },
      {
        icon: "🔔",
        title: "Bật thông báo",
        steps: [
          <>
            Tab <B>Hồ sơ</B> → <B>🔔 Thông báo</B> → <B>Bật</B>, rồi cho phép khi điện thoại hỏi. Bấm <B>Gửi thử một thông báo</B> để kiểm
            tra.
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
          <>
            Mỗi máy bật riêng. Muốn tắt thì bấm <B>Tắt</B> ở cùng chỗ.
          </>,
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
            Bấm nút, chọn sự cố: <B>🔧 Sự cố xe</B>, <B>🤕 Ngã xe</B>, <B>🧭 Bị lạc</B>, <B>⛽ Hết xăng</B>. App tự lấy vị trí (lần đầu cho
            phép quyền vị trí).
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
        title: "Chơi game cùng nhóm",
        steps: [
          <>
            Bấm <B>🎮</B> ở góc trên Trang chủ, chọn game rồi bấm <B>Tạo phòng</B>. Bấm <B>Mời</B> gửi link hoặc đọc mã phòng 4 số cho mọi
            người. Người được mời nhập mã vào ô <B>Vào phòng của bạn bè</B> (ô này luôn nằm trên cùng khi cuộn) rồi bấm <B>Vào</B>.
          </>,
          <>
            <B>⚔️ Song đấu Bốc Đầu</B> (đúng 2 người, cần đăng nhập): chủ phòng tạo phòng, gửi mã 4 số, chọn <B>xe cho cả hai</B> (mọi xe
            trừ 2 cẳng, kể cả Exciter và R 1250 GS chưa mở khoá, hoặc 🎲 Ngẫu nhiên) rồi bấm <B>⚔️ Bắt đầu song đấu</B>. Không có ai đấu
            cùng thì chủ phòng bấm <B>🤖 + Bot</B> để đấu với máy (đấu với máy không lưu kết quả); bấm <B>Bỏ bot</B> để cho bot ra.
          </>,
          <>
            Song đấu: hai máy đếm ngược 3‑2‑1 rồi cùng chạy trên <B>cùng một con đường</B> (vật cản, vật phẩm, chim, máy bay giống hệt nhau;
            tốc độ tăng theo quãng đường, như nhau cho cả hai). Đối thủ hiện là một <B>bóng mờ</B> có tên trên đầu; ra khỏi màn hình thì
            hiện “◀ tên −35m” hoặc “tên +80m ▶”. Ai <B>ngã trước thì thua</B> (không hồi sinh); hai người ngã cách nhau dưới nửa giây thì ai
            đi xa hơn thắng; hết <B>5 phút</B> mà cả hai còn chạy thì ai nhiều điểm hơn thắng. Mất kết nối quá 10 giây là thua.
          </>,
          <>
            Song đấu: nút <B>🎁 Gửi hiệu ứng</B> (thay chỗ nút tạm dừng, 15 giây một lần) gửi đối thủ một hiệu ứng bất lợi ngẫu nhiên trong
            5 giây: 🍺 say xỉn, 🔧 hỏng IC, 🎈 lốp non hoặc 🌫️ sương mù. Khiên 🛡️ chặn được; vừa trúng thì được 3 giây miễn nhiễm. Trong
            song đấu <B>không có</B> bá khí, cửa hàng, hồi sinh, xăng, Kim Anh, tạm dừng; kỹ năng xe vẫn dùng như thường. Đấu xong, chủ
            phòng bấm <B>⚔️ Đấu lại</B> (đường mới) hoặc <B>🏍️ Đổi xe</B> (về sảnh chờ, giữ phòng và đối thủ).
          </>,
          <>
            <B>🛞 Chuyền lốp</B> (2–12 người): lốp “của ai đó trong nhóm” sắp nổ, rơi vào tay một người. Đang cầm lốp thì trả lời đúng câu
            hỏi nhanh là lốp tự chuyền cho một người ngẫu nhiên còn lại; lốp vừa tới tay ai thì ít nhất 3 giây sau mới có thể nổ. Lốp nổ
            trong tay ai thì người đó bị loại; người cuối cùng thắng.
          </>,
          <>
            <B>⛰️ Vượt Đèo</B> (chơi một mình, không cần chờ ai): chạm màn hình để Ride or Die bay lên vượt đèo, lách qua khe giữa các cột
            đá. Qua mỗi cột được 1 điểm; đâm cột hoặc rơi xuống đường là thua. Điểm cao nhất tuần của bạn được lưu lên bảng xếp hạng.
          </>,
          <>
            <B>🧩 Ghép Xế</B> (chơi một mình): bảng 7 × 8 ô toàn các xe của Bốc Đầu. Chạm 2 xe giống nhau mà nối được bằng một đường gấp
            khúc tối đa 2 lần, đi qua ô trống (cả vòng ngoài bảng), thì cả hai biến mất. Dọn sạch 28 cặp càng nhanh càng tốt: bảng xếp hạng
            xếp ai giải nhanh nhất. Hết nước đi thì tự xáo lại (miễn phí); mỗi lần bấm 💡 gợi ý hoặc 🔀 xáo bảng cộng 3 giây. Nút{" "}
            <B>🌀 Chế độ hỗn loạn</B> (dưới nút Bắt đầu): ghép xong mỗi cặp là bảng tự xáo lại, không có nút xáo; có bảng xếp hạng riêng.
          </>,
          <>
            <B>⏫ Lên Đời</B> (chơi một mình): trò 2048 nhưng thay số bằng xe, bảng 4 × 4; ghép ra Harley 48 lần đầu thì bảng mở rộng thành
            5 × 5 (thêm một cột bên phải, một hàng bên dưới, các xe giữ nguyên chỗ). Từ Z1000 trở lên, mỗi lần ghép ra một xe thì được tặng
            thêm 1 xe bậc ngay dưới nó (ra Z1000 tặng CL500, ra Harley tặng Z1000, ra GS tặng Harley, ra Exciter tặng GS, ra 2 cẳng tặng
            Exciter), rơi vào một ô trống bất kỳ; xe tặng không tính điểm. Vuốt (hoặc phím mũi tên) để dồn cả bảng về một phía; 2 xe giống
            nhau đâm vào nhau thì lên đời thành xe bậc trên, được cộng điểm bằng số của xe mới. Thang 13 bậc: Xe lăn (2), Xe đạp (4), TFX
            (8), MT-15 (16), R15 (32), XR190L (64), Rebel 300 (128), CL500 (256), Z1000 (512), Harley 48 (1024), R 1250 GS (2048), Exciter
            thần thánh (4096), và cuối cùng 2 cẳng (8192: giác ngộ, đi hết các xe rồi quay về đi bộ). Mỗi lượt xuất hiện thêm một xe mới:
            90% xe lăn, 9% xe đạp, 1% TFX. Lên tới R 1250 GS được chọn chơi tiếp hay dừng; bảng kín không còn nước đi là hết ván. Không có
            nút đi lại. Bảng xếp hạng tính theo điểm; ván đang chơi dở được giữ lại trên máy.
          </>,
          <>
            <B>🏕️ Thủ Đèo</B> (chơi một mình): thủ thành 20 màn có cốt truyện, cả đoàn giữ lều trại trên đèo. Quái đi theo đường đèo tới
            lều; lọt 1 con mất 1 máu lều (trâu, xe ben mất 2, trùm mất nhiều hơn), lều có 20 máu; lều còn từ 18 máu được 3 sao, từ 10 máu 2
            sao. Màn 1 có 10 đợt, mỗi màn sau thêm 1 đợt (màn 20 có 29 đợt), trùm ra ở đợt cuối màn 5, 10, 15, 20. Không gọi xe, không kéo
            ghép: xe mua ở <B>chợ</B>. Chợ có 5 thẻ (bấm giữ một thẻ để mua hết các thẻ cùng loại), roll 2 xăng, mỗi lần ra thẻ mới có 70%
            một thẻ đắt gấp đôi. Xe chia 5 bậc giá: 1 xăng (Xe lăn, Xe đạp, TFX, Xe máy điện, CBR150R, Suzuki R150, Goldwing, WR155), 2 xăng
            (MT-15, R15, XR190L, Rebel 300, XSR155, Z300, RC 390: mỗi phát kết liễu có 40% được +0,5 sát thương vĩnh viễn, tối đa +30, +80,
            +160 theo 1, 2, 3 sao ở Đèo vô tận, +10, +20, +40 ở màn chính tuyến), 3 xăng (CL500, Duke 790, CB650R, Trident 660, Monster 821,
            Ninja 650, CB500X), 4 xăng (Harley 48, R 1250 GS, Z1000, Speed Triple, MT-09: mỗi quái hạ gục +6 sát thương vào kho chung của
            mọi MT-09, cứ 300 sát thương đã tích thì mỗi phát thêm 0,25% máu tối đa của quái, bắn nhanh thêm 2% và thêm 0,2% kết liễu ngay
            quái thường; kho chỉ tính đủ cho MT-09 trên bãi, MT-09 ở hàng chờ kể cả ô nạp chỉ được 10%) và 5 xăng (Exciter, 2 cẳng,
            Hayabusa); mỗi xe có kỹ năng riêng, chạm vào xe để xem đúng kỹ năng khi đang chơi. Mua đủ 3 chiếc giống nhau là tự lên 1 sao, kể
            cả xe đang đánh trên bãi; tối đa 3 sao = 9 chiếc (thẻ sắp lên 2 sao có nền vàng nhạt, chiếc thứ 9 nhấp nháy; xe đã 3 sao thì chợ
            ra ít đi một nửa). Xe 3 sao loại 1–4 xăng mạnh thêm 5%, 10%, 15%, 20%; xe 5 xăng lên sao mạnh vọt. Tầm bắn theo sao: 1 sao tới
            con đường sát ô, 2 sao qua 2 con đường, 3 sao cả bản đồ (xe 5 xăng và MT-09 luôn cả bản đồ; Harley 48 và R 1250 GS: 1 sao đã qua
            2 con đường, 2 sao cả bản đồ). Kho có giới hạn số chiếc mỗi xe (22, 19, 18, 12, 9 theo bậc; riêng MT-09 chỉ 9 chiếc); 2 cẳng 3
            sao hoá <B>Máy cày</B> (thành tựu nông dân): cứ 0,8 giây phóng 1 tên lửa nhỏ. Bấm nâng chợ là lên 1 cấp (8, 16, 32, 48, 80, 105,
            200, 348 xăng; lên cấp 6 phải bấm 2 lần, cấp 7 bấm 3 lần, cấp 8 bấm 5 lần, cấp 9 bấm 6 lần, giá chia đều mỗi lần; mỗi khi qua
            đợt giá lần bấm kế tiếp tự giảm 2 xăng, giảm hết thì tự lên): tỉ lệ ra xe xịn cao hơn (xe 5 xăng chỉ ra từ cấp 7: 0,1%, cấp 8:
            0,5%, cấp 9: 1,75%) và bãi chứa thêm xe (Đèo vô tận: chợ cấp 1–9 cho 3, 5, 7, 8, 9, 10, 11, 13, 15 xe, đủ 15 ô ở cấp 9). Xăng có
            khi qua đợt (6, tăng dần tới 15, cộng lãi mỗi 10 xăng đang giữ được thêm 1, tối đa 10), hạ trùm (+5) và can 🛢️ trên đường (+1);
            bán xe hoàn đủ tiền. Hàng chờ 8 ô, xe ở hàng chờ không đánh. Kéo xe vào ô trống để dời chỗ (đang có quái thì xe phải dắt 1 giây
            mới bắn), vào xe khác để đổi chỗ, vào 🗑️ để bán. Bấm 📊 xem sát thương từng xe trong đợt (kèm % trên tổng). Quái vừa đổ đèo được
            miễn nhiễm sát thương 1 giây. Quái: gà, chó, muỗi (cả đàn), trâu, sương mù (tàng hình tới khi lại gần xe hoặc bị GS soi), xe ben
            (có giáp, Harley phá giáp), gió lốc (quái quanh nó chạy nhanh hơn). Trùm: Mèo nhảy cóc và ngủ giữa đường; Đèn Đỏ bật đỏ thì xe
            dừng bắn, bật xanh thì xe bắn gấp đôi; Thần Chết khoá lần lượt từng xe, mỗi xe đứng im 2 giây; trùm cuối màn 20 giữ bí mật tới
            khi gặp. Lần đầu hạ mỗi trùm (đã đăng nhập) được thưởng bá khí dùng ở cửa hàng Bốc Đầu: Mèo 1.000, Đèn Đỏ 2.000, Thần Chết
            3.000, trùm cuối 5.000. <B>♾️ Đèo vô tận: Chợ xe</B> luôn mở, không cần qua 20 màn: cùng luật chợ, bãi 15 ô, 149 đợt (thêm Honda
            Cub, Honda Lead; hạ trùm đợt 10 được quay 1 lần vòng Cơ duyên phượt thủ: 3 máy nhân bản mini cho xe từ 3 xăng trở xuống, 10 lần
            roll miễn phí, 1 xe 4 xăng, 20 xăng, 1 xe 2 xăng 2 sao, hoặc mỗi lần bấm nâng chợ đều làm mới chợ; qua đợt 60 kích hoạt hệ thống
            mê đi phượt: quay 1 lần nhận ngẫu nhiên 150 xăng, 1 máy nhân bản tạo thêm 1 bản 1 sao của xe bất kỳ, 1 xe 4 xăng 3 sao, mọi xe
            bắn nhanh hơn 10%, hoặc 1 xe 5 xăng 2 sao; qua đợt 149 (trùm của đợt 150 ra ở đợt 149) thì phi đội máy bay ném bom nổ tung mọi
            xe, mỗi xe cộng điểm bằng giá trị của nó × 300, rồi ván kết thúc), cứ 10 đợt một trùm (Mèo, Bò húc lên, Khủng long gầm làm xe
            gần nó bắn chậm, Đèn Đỏ, Thần Chết, Kim Anh; riêng đợt 149 là trùm cuối Điện thoại: gửi thông báo chạy rất nhanh, làm 2 xe mải
            lướt mạng quên bắn, gần hết pin thì cắm sạc hồi máu), lều chỉ 1 máu nhưng lần đầu có quái chạm lều thì máy cày chui ra chạy
            ngược cả con đường cán chết mọi quái (1 lần mỗi ván), lều còn máy cày thì có khiên 🛡️ bên cạnh, tới lúc phi đội tới mà khiên còn
            nguyên thì +100.000 điểm; có nút tua nhanh ×2. <B>🧩 Tộc hệ</B> (chỉ ở Đèo vô tận): đếm số mẫu xe khác nhau đang ở trên bãi
            (hàng chờ không tính), đủ mốc thì có hiệu ứng, xem ở dải tộc hệ trên chợ (chạm để mở bảng). Naked (3/5/7/11 xe: mỗi quái bị hạ
            cho điểm Naked, đủ mốc 10, 100, 1.000, 2.500, 10.000, 25.000, 60.000, 100.000 nhận xăng, roll free, máy nhân bản, xe 4 xăng, xe
            5 xăng, xe Naked mạnh thêm; sau 100.000 cứ thêm 10.000 điểm Naked +100.000 điểm); Yamaha (3/5/7: bắn liên tục thì bốc đầu, bắn
            nhanh gấp đôi và xuyên thêm 1 quái); Honda (3/5/7: thêm lãi theo xăng đang giữ, roll 1 xăng, thẻ Honda giảm nửa giá); Kawasaki
            (3: Green Rage, quái càng gần lều càng bắn nhanh, Z1000 buff cả 8 ô quanh); Sport (3/5/7: chí mạng ×3, mốc cao nổ lan); Địa hình
            (3/5: vũng bùn làm chậm, trượt ngã); Touring (2/3/5: đứng kề nhau mạnh hơn, bóp còi làm trùm choáng); Cào cào (2: đạn nảy, làm
            chậm); Thô sơ (1/3: xe kề bên mạnh hơn, cứu lều 1 lần); Chí tôn (2 cẳng: mọi xe mạnh hơn, mỗi đợt đá quái đầu tiên chạm lều về
            giữa đèo). Bảng xếp hạng của Thủ Đèo tính điểm ở đây: muỗi 25, gà 50, chó 75, Honda Cub 100, sương mù 200, gió lốc và hồn ma
            250, Honda Lead 250, trâu 300, xe ben 400, trùm con của Kim Anh 500; trùm Mèo 10.000, Bò 12.000, Đèn Đỏ và Thần Chết 15.000,
            Khủng long 20.000, Kim Anh 30.000, thông báo 50, Điện thoại 50.000. Đang chơi mà đóng app thì lần sau chơi tiếp từ đầu đợt đang
            dở. Trên bản đồ màn chơi có avatar của mọi người ở màn họ đang chơi tới; chơi lúc offline thì lần sau đăng nhập có mạng tiến độ
            và kỷ lục tự gửi lên.
          </>,
          <>
            <B>🏍️ Bốc Đầu</B> (chơi một mình): chọn xe (R15, MT-15, Z1000, Harley 48… cả xe đạp, máy cày, xe lăn) rồi chạy. Chạm để nhảy qua
            cọc, rào, lốp và ổ gà; đang bay chạm thêm để nhào lộn, mỗi cú +10 và luôn tiếp đất an toàn. Mỗi xe có một <B>kỹ năng</B> riêng
            (nút tròn góc phải, dùng xong chờ hồi chiêu): máy cày húc tung vật cản thành bá khí, Harley có khiên đỡ 2 cú đâm, Z1000 gầm vỡ
            vật cản thành bá khí, xe lăn được ưu tiên dọn đường… Càng xa càng nhiều thử thách: đinh (thủng lốp, chậm), nước và bùn (chậm,
            nhảy thấp), barie (thanh chắn ngang trên cao: đừng nhảy, cứ chạy chui qua bên dưới; nhảy lên là đập vào thanh chắn), chó và
            trâu, xe tải (nhảy lên được nóc thì chạy trên đó, chỉ đâm vào thành mới ngã), đá rơi, sương mù, từ 300 điểm chim và máy bay trên
            trời (nhảy thường không chạm tới, nhảy cao hay bay chong chóng tre thì coi chừng, đâm là ngã), và từ 1500 điểm có vệt nứt quá
            rộng để nhảy qua, phải nhảy lên cầu treo bắc ngang mới đi tiếp được; ngày kéo dài 80 giây rồi tới đêm 40 giây, ban đêm chỉ thấy
            2/3 quãng đường phía trước và tốc độ không tăng. Mỗi 1000 điểm Kim Anh ra đố một câu (phép tính, đoán màu mực của chữ, hoặc đoán
            chìa khoá ở cốc nào sau khi trộn 5 chiếc cốc): đúng được chọn một vật phẩm ngẫu nhiên hoặc 100 bá khí, sai là bị đấm văng khỏi
            xe, −300 điểm. Chọn <B>2 cẳng</B> (đi bộ, mở khoá bằng 1.111 bá khí, không cần đăng nhập) thì xuyên mọi vật cản tới 1000 điểm,
            gặp Kim Anh, rồi bị Vinh hỏi “Sao lại gặp Kim Anh?” và đấm bay hết điểm (trả lời gì cũng vậy), sau đó được bồi thường một xe
            ngẫu nhiên cùng 2 vật phẩm ngẫu nhiên khác nhau và chơi lại từ đầu bằng xe đó (2 cẳng có bảng xếp hạng riêng, không tính vào
            bảng chung; lúc đi bộ chưa có bá khí, nhận xe rồi mới có). Mỗi xe có bảng kỷ lục riêng. Bấm <B>Dẫn đoàn</B> (không có cho 2
            cẳng) để xuất phát một mình rồi nhảy lên đón người 🙋 dọc đường, mỗi người thêm một xe ngẫu nhiên vào đoàn (tối đa 8); đâm vật
            cản thì rớt một xe ở cuối, xe dẫn đoàn rớt sau cùng, rớt nốt là thua; không gặp Kim Anh mà cứ 500 điểm qua một tỉnh, từ Hà Giang
            tới Cà Mau (63 tỉnh), mỗi tỉnh +50 bá khí, đi hết lần đầu nhận huy hiệu 🏅 Xuyên Việt; tốc độ tăng dần như chạy một mình (tối đa
            680), điểm +20% (R 1250 GS dẫn đoàn thêm 15% nữa), bá khí nhặt được ít hơn, bảo hiểm không dùng được; có bảng xếp hạng riêng,
            kèm tỉnh xa nhất đã tới.
          </>,
          <>
            <B>💠 Bá khí</B> trong Bốc Đầu: lơ lửng trên vật cản, nhảy lên chạm là +15. Thỉnh thoảng có nam châm 🧲 (hút bá khí trên màn
            hình), kính lúp 🔍 (nhìn xa hơn) và chong chóng tre 🚁 (xe bay cao, giữ tay để hạ thấp ăn bá khí, va vật cản vẫn bị tính), mỗi
            món 15 giây; khiên 🛡️ (hất văng mọi vật cản, nhưng không nhào lộn được), mưa bá khí 🌧️ (mọi vật cản biến thành 5 bá khí, mỗi
            viên +5) và x2 (điểm, bá khí gấp đôi), mỗi món 8 giây. Ăn trùng thì thời gian về lại từ đầu. Từ 700 điểm có thêm vật phẩm xấu
            (vòng đỏ, mỗi cái 5 giây; né được hoặc khiên chặn được): say xỉn 🍺 (màn hình chao, nhảy trễ; Bò húc chặn), hỏng IC 🔧 (không có
            kỹ năng, hồi chiêu đứng yên; Motul rút còn 2 giây), lốp non 🎈 (nhảy thấp 20%, không nhào lộn; Michelin chặn), phạt nguội 🚓 (bá
            khí nhặt được không tính; bảo hiểm nộp thay). Kim Anh không tặng vật phẩm xấu. Mỗi cú giữ tay nhảy cao được thêm +1 bá khí, mỗi
            cú nhào lộn +5 bá khí (+15 nếu có lốp Michelin). Xe máy cần <B>xăng</B> ⛽: thanh nhiên liệu cạn dần theo quãng đường (đầy bình
            đi được 560 điểm đường), ăn bình xăng trên đường là đầy lại; các bình cách nhau vừa đủ, ăn trượt một bình là hết xăng: bỏ 200 bá
            khí đổ đầy để chạy tiếp, không thì thua (xe đạp, xe lăn không cần xăng mà cần thể lực 🍗, nạp bằng đùi gà theo cùng cách; 2 cẳng
            không cần gì). Bị đâm thì bỏ bá khí để <B>hồi sinh</B>, chạy tiếp và bất tử 3 giây: lần đầu 150, mỗi lần sau trong cùng ván đắt
            hơn 20%. Cửa hàng bán Motul (điểm +10%), bảo hiểm (đâm không sao, hồi 25 giây), lốp Michelin (nhào lộn +20 điểm và +15 bá khí),
            Bò húc (120 bá khí: không gặp đinh, câu đố Kim Anh dễ hơn: 10 giây, câu đố màu 3 lựa chọn, cốc trộn chậm hơn 30%) , Monster (140
            bá khí: nhìn xa hơn, sương mù mờ một nửa), Đèn trợ sáng giá rẻ (85 bá khí: tự bật 5 giây khi sương mù, 10 giây khi trời tối; đi
            R 1250 GS thì không bật và không bị trừ), Nỏ cao su 🏹 (668 bá khí: xuất phát bị kéo căng rồi phóng thẳng về trước 300–600 điểm,
            phá tan mọi vật cản trên đường, mỗi cái +5 bá khí, và hút hết bá khí lơ lửng vào người), Khế ước quỷ dữ (888 bá khí: không còn
            vật phẩm tốt nào, kể cả quà Kim Anh (vật phẩm xấu vẫn có), nhưng điểm x2, bá khí x1,5, hồi sinh đắt hơn 30%); bật “Mang theo”
            thì mỗi ván tốn 1 cái. Xe <B>Exciter</B> mở bằng 8.386 bá khí (cần đăng nhập, dùng được 15 ngày, hết hạn thì mở lại) và được bắt
            chó ven đường để kiếm thêm; xe <B>R 1250 GS</B> mở bằng 3.836 bá khí (không cần đăng nhập), đèn của nó soi sáng hết màn đêm
            trong 10 giây. Mỗi ngày bấm <B>Điểm danh</B> ở màn chọn xe nhận thêm 500 bá khí. Đăng nhập thì bá khí lưu vào tài khoản, không
            thì lưu trên máy.
          </>,
          <>
            <B>🐺 Ma sói</B> (4–16 người, ngồi cùng nhau): chủ phòng chọn có quản trò thật hay để app tự dẫn, rồi bấm <B>Chia vai</B>. Giữ
            ngón tay lên thẻ để xem vai.
          </>,
          <>
            Ma sói, ban đêm: ai cũng chọn một người rồi bấm <B>Xác nhận</B>, sau đó đọc kết quả và bấm <B>Đã xem</B>. Ai cũng bấm như nhau
            nên không lộ vai. Ban ngày: thảo luận 45 giây rồi bỏ phiếu công khai.
          </>,
        ],
        notes: [
          <>
            Bảng xếp hạng nằm trong từng game: Chuyền lốp và Song đấu (số trận thắng) hiện trong phòng chơi, Vượt Đèo, Bốc Đầu, Ghép Xế, Lên
            Đời và Thủ Đèo có nút 🏆 Xếp hạng ở góc trên.
          </>,
          <>Lâu không ai chơi thì máy chủ ngủ say; lần vào đầu chờ đánh thức trong giây lát.</>,
          <>
            <B>Mất mạng vẫn chơi được</B> Vượt Đèo, Bốc Đầu, Ghép Xế, Lên Đời và Thủ Đèo (app tự lưu sẵn khi có mạng, sau khi đăng nhập và
            mở app ít nhất một lần). Lúc offline, kỷ lục và bá khí chỉ lưu trên máy, không cộng vào tài khoản hay bảng xếp hạng. Màn “Đang
            không có mạng” có sẵn nút vào từng game.
          </>,
        ],
      },
      {
        icon: "🤖",
        title: "Hỏi ROD AI (trợ lý)",
        steps: [
          <>
            Bấm nút <B>🤖</B> tròn ở góc phải dưới (có ở mọi trang, trừ trong game) để mở <B>ROD AI</B>, trợ lý của Ride or Die. Hỏi cách
            dùng app, luật các game, hoặc trò chuyện vui về đi phượt.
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
      {
        icon: "❓",
        title: "Mở lại hướng dẫn này",
        steps: [
          <>
            Bấm <B>?</B> ở góc trên Trang chủ, hoặc tab <B>Hồ sơ</B> → <B>Hướng dẫn sử dụng</B>.
          </>,
        ],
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
            Vào tour → <B>Sửa</B> ở góc trên: đổi thông tin, người đi, thêm số điện thoại cho khách.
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
          <>
            Xong bấm <B>Lưu đội hình</B>.
          </>,
        ],
        notes: [
          <>Trên điện thoại, chạm giữ một chút rồi mới kéo; vuốt nhanh là cuộn trang.</>,
          <>Người mới thêm vào tour nằm cuối, đi một mình. Tour đã kết thúc vẫn sửa đội hình được.</>,
        ],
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
          <>
            Đổi lại bằng nút <B>Đổi</B> trên thẻ thời tiết.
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
          <>
            Prompt đã được copy: dán vào ChatGPT, Gemini… để AI vẽ. Chưa copy được thì bấm <B>📋 Copy lại</B>.
          </>,
        ],
        notes: [
          <>Xếp đội hình trước để poster vẽ đúng thứ tự xe.</>,
          <>
            Hoặc bấm <B>🖼️ Vẽ poster bằng AI (Cloudflare)</B> để app tự vẽ luôn, miễn phí: AI vẽ phong cảnh nơi đến với đoàn xe nhỏ, app tự
            viết chữ lên (logo Ride or Die, tên tour, ngày, địa điểm, đội hình, hashtag) nên chữ luôn đúng chính tả. Không ưng thì{" "}
            <B>🔁 Vẽ lại</B>; <B>⬇️ Lưu ảnh</B> (trên iPhone chọn “Lưu hình ảnh”); <B>🏷️ Đặt làm ảnh bìa tour</B>. Tối đa khoảng 20 ảnh mỗi
            ngày.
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
          <>
            Bấm <B>Sửa</B> cạnh một nơi để đổi thông tin hoặc xoá.
          </>,
        ],
        notes: [
          <>
            Lấy link: trong Google Maps bấm <B>Chia sẻ</B> → <B>Sao chép đường liên kết</B>.
          </>,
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
            Bấm <B>⋯</B> ở bài bất kỳ → <B>Xoá</B>. Chỉ người đăng mới sửa được bài. Bình luận thì chỉ người viết tự xoá.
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
