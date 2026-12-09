import type { ReactNode } from "react";

/** One guide topic: a title and numbered steps, plus optional notes. */
export type Topic = { icon: string; title: string; steps: ReactNode[]; notes?: ReactNode[] };
export type Section = { title: string; topics: Topic[] };

const B = ({ children }: { children: ReactNode }) => <b className="text-ink">{children}</b>;

const STATUS_NOTE = (
  <>
    Nhãn trạng thái trên ảnh bìa: <B>🗓 Sắp diễn ra</B>, <B>🏍 Đang diễn ra</B>, <B>⏳ Chờ tổng kết</B> (đã đi xong, chờ admin chốt chi phí)
    và <B>🏁 Đã kết thúc</B>.
  </>
);

const PLACES: Topic = {
  icon: "📍",
  title: "Những nơi đã ghé qua",
  steps: [
    <>
      Tab <B>Đã ghé qua</B> ở thanh dưới là dòng thời gian các địa điểm nhóm đã tới, mới nhất ở trên.
    </>,
    <>Các nơi ghé cùng một ngày nằm chung một khung. Mỗi nơi có những người đã ghé, kể cả khách.</>,
    <>
      Bấm <B>Google Maps ↗</B> dưới tên một nơi để mở nơi đó trên Google Maps, hoặc <B>Xem tour</B> để mở tour của chuyến đó.
    </>,
    <>
      Đầu dòng thời gian là hành trình vẫn đang tiếp tục; cuối cùng là lúc mọi người <i>“còn là những biker solo”</i>.
    </>,
    <>
      Mỗi địa điểm có nút <B>📷 Album</B>: ai cũng xem được, bấm vào ảnh để xem to và vuốt qua lại.
    </>,
    <>
      Địa điểm thuộc một tour: album tự có <B>ảnh khoảnh khắc của tour</B>, đăng khoảnh khắc là ảnh vào album ngay. Các điểm cùng tour nằm
      chung một khung: tên tour và nút <B>Xem tour</B>, rồi danh sách địa điểm, danh sách thành viên của cả tour, cuối cùng là nút{" "}
      <B>📷 Album tour</B>.
    </>,
    <>
      Admin, người có tên ở địa điểm và người tham gia tour (đã đăng nhập) bấm <B>📷 Thêm ảnh</B> để đăng thêm, chọn nhiều ảnh một lúc, ảnh
      lên album ngay không cần duyệt.
    </>,
    <>
      Ảnh mình đăng có dấu <B>×</B> ở góc để tự xoá. Ảnh khoảnh khắc thì xoá trong bài khoảnh khắc.
    </>,
    <>
      Bấm thẻ <B>🗺 Bản đồ hành trình</B> ở đầu trang để thấy mọi nơi đã đi trên một bản đồ. Bấm vào ghim để xem tên, ngày và mở album; ghim
      có số là nhiều lần ghé cùng một chỗ.
    </>,
  ],
  notes: [
    <>
      Mỗi album nhận tối đa <B>100 ảnh đăng thẳng</B>; ảnh khoảnh khắc không tính vào giới hạn này.
    </>,
    <>Chỉ hiện những nơi đã tới (từ hôm nay trở về trước).</>,
    <>Danh sách người ở mỗi nơi có thể chưa đủ. Bạn có đi mà chưa thấy tên thì nhắn admin thêm vào nhé.</>,
  ],
};

const FORMATION_VIEW: Topic = {
  icon: "🧭",
  title: "Xem đội hình",
  steps: [
    <>
      Vào tour, tab <B>Đội hình</B>: thứ tự các xe khi chạy, xe trên cùng là <B>🚩 Dẫn đoàn</B>, xe dưới cùng là <B>🔚 Chốt đoàn</B>.
    </>,
    <>
      Mỗi xe có cột <B>Xế</B> (người lái) và <B>Ôm</B> (người ngồi sau); ô trống là đi một mình.
    </>,
  ],
  notes: [<>Đội hình do admin xếp. Nếu thấy dòng “Admin chưa xếp đội hình” thì danh sách đang tạm xếp theo tên.</>],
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
            Tab <B>Trang chủ</B> liệt kê các tour, mới nhất ở trên, kèm ảnh khoảnh khắc mới nhất.
          </>,
          <>Bấm vào một tour để xem ảnh bìa (bấm vào ảnh để phóng to), lịch trình, người tham gia, khoảnh khắc và đội hình.</>,
        ],
        notes: [STATUS_NOTE, <>Chi phí và tổng kết của tour chỉ hiện khi đã đăng nhập.</>],
      },
      {
        icon: "🙋",
        title: "Xin tham gia tour",
        steps: [
          <>
            Tour <B>🗓 Sắp diễn ra</B> có nút <B>🙋 Xin tham gia</B> (ở thẻ tour trên Trang chủ và trong trang tour).
          </>,
          <>
            Bấm nút, nhập <B>tên</B> và <B>số điện thoại</B> của bạn rồi gửi.
          </>,
          <>Admin sẽ liên hệ và duyệt. Được duyệt, bạn có tên trong tour với tư cách khách.</>,
        ],
        notes: [
          <>Số điện thoại đã có tài khoản thành viên thì hãy đăng nhập rồi mới bấm xin tham gia.</>,
          <>Tour đang diễn ra hoặc đã đi xong thì không xin tham gia được nữa.</>,
        ],
      },
      {
        icon: "📸",
        title: "Xem khoảnh khắc",
        steps: [
          <>
            Tab <B>Khoảnh khắc</B> trộn ảnh của mọi tour. Cuộn xuống để tải thêm.
          </>,
          <>Gõ vào ô tìm kiếm (nội dung, người đăng, tên tour) hoặc chọn tag tour để lọc.</>,
          <>Bấm vào ảnh để xem toàn màn hình, vuốt để chuyển ảnh.</>,
          <>
            Bấm vào chữ hoặc giờ đăng (hay nút <B>💬 Bình luận</B>) để mở khoảnh khắc và đọc bình luận. Đăng nhập để yêu thích và bình luận.
          </>,
          <>
            Bấm <B>Chia sẻ</B> dưới khoảnh khắc để gửi link qua Zalo, Messenger…; người nhận xem được ngay, không cần đăng nhập.
          </>,
        ],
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
            Bấm <B>Đăng nhập</B> ở thanh dưới, rồi chọn <B>Đăng ký</B>.
          </>,
          <>Điền tên, số điện thoại, ngày sinh, ảnh đại diện và đặt mật khẩu (ít nhất 6 ký tự).</>,
          <>Gửi đăng ký và chờ admin duyệt. Được duyệt rồi mới đăng nhập được.</>,
        ],
        notes: [<>Nếu bạn từng đi tour với tư cách khách, admin có thể ghép lịch sử tour và chi phí đó vào tài khoản mới.</>],
      },
      {
        icon: "🔑",
        title: "Đăng nhập",
        steps: [
          <>
            Bấm <B>Đăng nhập</B>, nhập số điện thoại và mật khẩu.
          </>,
          <>Nếu admin tạo tài khoản giúp bạn, hãy dùng mật khẩu tạm admin gửi.</>,
          <>Lần đầu đăng nhập, app sẽ yêu cầu thêm ảnh đại diện, kiểm tra thông tin và đặt mật khẩu của riêng bạn.</>,
        ],
        notes: [<>Quên mật khẩu: nhờ admin đặt lại, admin sẽ gửi bạn mật khẩu tạm mới.</>],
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
            Tab <B>Trang chủ</B> liệt kê các tour. Bấm vào một tour để xem chi tiết.
          </>,
          <>
            Trong tour có 4 tab: <B>Khoảnh khắc</B>, <B>Đội hình</B>, <B>Chi phí</B> và <B>Tổng kết</B>.
          </>,
          <>
            Tour bạn có tên ghi <B>“Bạn và N người khác tham gia”</B>. Bấm vào avatar người tham gia để xem hồ sơ của họ.
          </>,
        ],
        notes: [
          STATUS_NOTE,
          <>
            Tour <B>🏁 Đã kết thúc</B> đã được admin chốt: chi phí không đổi được nữa, nhưng vẫn đăng khoảnh khắc được.
          </>,
        ],
      },
      {
        icon: "🌦",
        title: "Xem thời tiết của tour",
        steps: [
          <>
            Tour <B>sắp diễn ra</B> hoặc <B>đang diễn ra</B> có thẻ <B>🌦 Thời tiết</B> ngay dưới phần giới thiệu: mỗi ngày đi một ô, có
            nhiệt độ thấp nhất – cao nhất và khả năng mưa.
          </>,
          <>Bên dưới có gợi ý nên mang gì: áo mưa, áo ấm, cẩn thận sương mù hay gió mạnh.</>,
        ],
        notes: [
          <>Dự báo có từ khoảng 2 tuần trước ngày đi; xa hơn 1 tuần thì còn thay đổi nhiều, nên xem lại trước hôm đi.</>,
          <>Chưa thấy thẻ thời tiết là admin chưa chọn vị trí cho tour.</>,
        ],
      },
      {
        icon: "📴",
        title: "Mất sóng giữa đường",
        steps: [
          <>
            Từ 2 ngày trước khi đi và trong lúc đi, mỗi lần bạn mở app khi có mạng, app tự lưu vào máy: <B>người đi kèm nút gọi</B>,{" "}
            <B>đội hình</B> và thông tin tour.
          </>,
          <>
            Khi mất sóng, mở app sẽ hiện trang lưu đó: gọi được <B>115 / 113 / 114</B>, gọi từng người, và <B>✉️ Gửi SMS kèm vị trí</B> (GPS
            vẫn chạy khi không có mạng) cho dẫn đoàn, admin.
          </>,
        ],
        notes: [<>Nhớ mở app ít nhất một lần khi còn mạng trước khi lên đèo. Đăng xuất sẽ xoá bản lưu.</>],
      },
      {
        icon: "🙋",
        title: "Xin tham gia tour",
        steps: [
          <>
            Tour <B>🗓 Sắp diễn ra</B> mà bạn chưa có tên sẽ có nút <B>🙋 Xin tham gia</B> (ở thẻ tour trên Trang chủ và trong trang tour).
          </>,
          <>
            Bấm nút là gửi yêu cầu ngay, nút đổi thành <B>⏳ Đã xin tham gia · chờ admin duyệt</B>.
          </>,
          <>
            Theo dõi trong tab <B>Chờ duyệt</B>, mục <B>Chờ xác nhận tham gia</B>. Đổi ý thì bấm <B>Huỷ</B>.
          </>,
          <>Được duyệt, bạn có tên trong tour. Bị từ chối, lý do (nếu có) hiện ở mục đó.</>,
        ],
        notes: [
          <>
            Chỉ xin tham gia được tour chưa diễn ra. Tour đã đi rồi thì dùng <B>Điểm danh</B> bên dưới.
          </>,
        ],
      },
      {
        icon: "🙋",
        title: "Điểm danh tour đã đi",
        steps: [
          <>
            Bạn đã đi một tour mà danh sách chưa có tên? Tour đang diễn ra hoặc đã đi xong, chưa có khoản chi nào, sẽ có nút{" "}
            <B>🙋 Điểm danh</B> cạnh nút <B>Chia sẻ</B> ở Trang chủ (và trong trang tour).
          </>,
          <>
            Bấm nút, xác nhận <B>Gửi yêu cầu</B>. Nút đổi thành <B>⏳ Chờ bổ sung</B>, bấm <B>Huỷ</B> nếu đổi ý.
          </>,
          <>Admin duyệt xong, bạn có tên trong tour.</>,
        ],
        notes: [<>Nút chỉ hiện khi bạn đã đăng nhập, và không hiện với tour đã có khoản chi.</>],
      },
      {
        icon: "🗺️",
        title: "Cuối tuần này đi đâu?",
        steps: [
          <>
            Khi cuối tuần này (thứ 7, chủ nhật) chưa có tour, đầu <B>Trang chủ</B> hỏi: <i>“tên bạn ơi, cuối tuần này cậu muốn đi đâu?”</i>
          </>,
          <>
            Bấm <B>Trả lời</B>, gõ tên địa điểm rồi bấm <B>Gửi</B>.
          </>,
          <>
            Ngay dưới nút Trả lời là danh sách <B>Mọi người muốn đi</B>; nhiều gợi ý thì cuộn trong khung đó.
          </>,
          <>
            Trong lúc gõ, nếu ai đó đã gợi ý nơi tương tự, app báo <i>“… có vẻ cũng muốn đi …”</i>: bấm <B>Đồng ý</B> để đi cùng thay vì tạo
            gợi ý mới.
          </>,
          <>
            Mỗi gợi ý ghi <i>“A, B muốn đi …”</i>, nơi nhiều người muốn nhất ở trên. Bấm <B>Đồng ý</B> để thêm tên mình; bấm{" "}
            <B>✓ Đã đồng ý</B> lần nữa để rút lại.
          </>,
          <>
            Chưa chọn nơi nào mà đã có từ 2 gợi ý? Bấm <B>🤔 Tôi phân vân</B> để quay <B>vòng quay</B> các địa điểm, rồi bấm{" "}
            <B>Xác nhận đi</B> (giống bấm Đồng ý) hoặc <B>Quay lại</B>.
          </>,
        ],
        notes: [
          <>Gợi ý được giữ sang các tuần sau, cho tới khi admin tạo tour từ gợi ý đó.</>,
          <>Câu hỏi để rủ nhau đi chơi, nên những câu trả lời kiểu “bận”, “ở nhà”, “không đi”… sẽ không gửi được.</>,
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
            Vào tour bạn tham gia, tab <B>Khoảnh khắc</B>, bấm <B>📸 Đăng khoảnh khắc</B>.
          </>,
          <>Chọn tối đa 10 ảnh và viết vài dòng nếu muốn.</>,
          <>
            Chờ ảnh tải xong rồi bấm <B>Đăng</B>.
          </>,
        ],
        notes: [<>Chỉ người có tên trong tour mới đăng được khoảnh khắc của tour đó.</>],
      },
      {
        icon: "❤️",
        title: "Yêu thích và bình luận",
        steps: [
          <>
            Bấm <B>♡ Yêu thích</B> dưới khoảnh khắc: tim chuyển <B>đỏ</B> là đã thích, bấm lần nữa để bỏ. Không có số đếm, chỉ để bạn đánh
            dấu bài mình thích.
          </>,
          <>
            Bấm <B>💬 Bình luận</B> để mở khoảnh khắc, viết ở ô dưới cùng rồi bấm <B>Gửi</B>.
          </>,
          <>
            Bấm <B>Trả lời</B> dưới một bình luận để trả lời riêng bình luận đó (chỉ trả lời được bình luận gốc, không trả lời tiếp vào trả
            lời).
          </>,
          <>
            Bình luận của mình sửa được trong 5 phút đầu (nút <B>Sửa</B>), và luôn có nút <B>Xoá</B>. Admin xoá được mọi bình luận. Xoá bình
            luận gốc thì các trả lời của nó cũng ẩn theo.
          </>,
        ],
        notes: [
          <>Có người bình luận khoảnh khắc của bạn hoặc trả lời bình luận của bạn, bạn sẽ nhận thông báo (nếu đã bật).</>,
          <>Ngoài danh sách khoảnh khắc hiện sẵn 2 bình luận mới nhất của mỗi bài.</>,
        ],
      },
      {
        icon: "✏️",
        title: "Sửa hoặc xoá khoảnh khắc của bạn",
        steps: [
          <>
            Bấm dấu <B>⋯</B> ở góc bài của bạn.
          </>,
          <>
            Chọn <B>Sửa</B> để đổi nội dung, thêm hoặc bớt ảnh; hoặc <B>Xoá</B> để xoá hẳn bài và ảnh.
          </>,
        ],
      },
      {
        icon: "🔎",
        title: "Tìm khoảnh khắc",
        steps: [
          <>
            Tab <B>Khoảnh khắc</B> trộn ảnh của mọi tour. Cuộn xuống để tải thêm.
          </>,
          <>Gõ vào ô tìm kiếm (nội dung, người đăng, tên tour) hoặc chọn tag tour để lọc.</>,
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
            Vào tour bạn tham gia, tab <B>Chi phí</B>, bấm <B>+ Thêm</B>.
          </>,
          <>Nhập nội dung, số tiền, ngày, người đã trả tiền.</>,
          <>
            Chọn <B>chia đều tất cả</B> hoặc tự chọn những người cùng chịu. Có thể kèm ảnh hoá đơn.
          </>,
          <>
            Lưu lại. Khoản chi sẽ <B>chờ admin duyệt</B> rồi mới được tính vào tổng kết.
          </>,
        ],
      },
      {
        icon: "⏳",
        title: "Theo dõi những gì đang chờ duyệt",
        steps: [
          <>
            Tab <B>Chờ duyệt</B> ở thanh dưới gom các yêu cầu tham gia tour và các khoản chi bạn đã thêm mà chưa được duyệt.
          </>,
          <>
            Khoản chi <B>bị từ chối</B> nằm trên cùng kèm lý do; số đỏ trên tab là số khoản bị từ chối.
          </>,
          <>
            Bấm <B>Sửa</B> để chỉnh rồi lưu, khoản chi được gửi duyệt lại. Hoặc bấm <B>Xoá</B> nếu không cần nữa.
          </>,
        ],
        notes: [<>Khoản chi đã được duyệt thì chỉ admin sửa được. Thấy sai, hãy báo admin.</>],
      },
      {
        icon: "🧾",
        title: "Xem tổng kết",
        steps: [
          <>
            Vào tour, tab <B>Tổng kết</B>.
          </>,
          <>Mỗi người đã trả tiền có một bảng riêng: ai cần chuyển cho họ bao nhiêu.</>,
          <>
            Số tiền là tạm tính cho tới khi admin xác nhận tour đã kết thúc, khi đó mỗi bảng hiện <B>✓ Done</B>.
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
            Tab <B>Thành viên</B> liệt kê cả nhóm, có ô tìm kiếm.
          </>,
          <>Người có sinh nhật trong tháng được nhắc ở đầu danh sách và có 🎂 cạnh tên.</>,
          <>Bấm vào một người để xem số điện thoại, ngày sinh và mạng xã hội.</>,
          <>
            Bấm biểu tượng TikTok, Instagram, X hoặc link Facebook để mở trang của họ. Facebook chỉ ghi tên/ID thì app <B>copy</B> lại để
            bạn dán vào ô tìm kiếm của Facebook.
          </>,
        ],
      },
      {
        icon: "🙂",
        title: "Hồ sơ của bạn",
        steps: [
          <>
            Tab <B>Hồ sơ</B> → <B>Sửa thông tin cá nhân</B>: đổi ảnh đại diện, tên, ngày sinh, mạng xã hội.
          </>,
          <>
            <B>Đổi mật khẩu</B>: nhập mật khẩu hiện tại và mật khẩu mới.
          </>,
          <>
            <B>Đăng xuất</B> ở cuối trang Hồ sơ.
          </>,
        ],
        notes: [<>Quên mật khẩu: nhờ admin đặt lại, admin sẽ gửi bạn mật khẩu tạm mới.</>],
      },
      {
        icon: "🔔",
        title: "Bật thông báo",
        steps: [
          <>
            Vào tab <B>Hồ sơ</B>, mục <B>🔔 Thông báo</B>, bấm <B>Bật</B> rồi cho phép khi điện thoại hỏi.
          </>,
          <>
            Bấm <B>Gửi thử một thông báo</B> để kiểm tra. Mỗi máy (điện thoại, máy tính) bật riêng.
          </>,
          <>
            Bạn sẽ được báo khi: có tour mới; được duyệt (hoặc chưa được duyệt) tham gia tour; khoản chi được duyệt hoặc bị từ chối; tour
            chốt tổng kết; có người cũng muốn đi nơi bạn gợi ý; sinh nhật đồng đội; và thứ 5 nếu cuối tuần chưa có tour.
          </>,
        ],
        notes: [
          <>
            <B>iPhone</B> (iOS 16.4 trở lên): phải cài app trước. Mở app bằng Safari → nút <B>Chia sẻ</B> → <B>Thêm vào MH chính</B>, rồi mở
            app <B>Ride or Die</B> từ màn hình chính và bật thông báo trong đó.
          </>,
          <>
            Không muốn nhận nữa thì bấm <B>Tắt</B> ở cùng chỗ.
          </>,
        ],
      },
      {
        icon: "🆘",
        title: "SOS khi gặp sự cố trên đường",
        steps: [
          <>
            Khi bạn đang trong một tour <B>🏍 Đang diễn ra</B>, giữa thanh menu dưới cùng có nút tròn đỏ <B>SOS</B>.
          </>,
          <>
            Bấm nút, chọn sự cố: <B>🔧 Sự cố xe</B>, <B>🤕 Ngã xe</B>, <B>🧭 Bị lạc</B> hoặc <B>⛽ Hết xăng</B>. App tự lấy vị trí hiện tại
            (lần đầu điện thoại hỏi quyền vị trí, bấm cho phép).
          </>,
          <>
            Bấm <B>🆘 Gửi SOS cho cả đoàn</B>: người trong tour và admin nhận thông báo khẩn, bấm vào là thấy bản đồ và nút{" "}
            <B>🧭 Chỉ đường</B> tới chỗ bạn.
          </>,
          <>
            Người tới giúp bấm <B>🏍 Tôi đang tới</B>, bạn sẽ được báo. Xong việc bấm <B>✅ Đã ổn, kết thúc SOS</B>.
          </>,
        ],
        notes: [
          <>
            Mất sóng không gửi được: bấm <B>✉️ Gửi SMS</B> (tin nhắn soạn sẵn kèm link vị trí gửi admin và dẫn đoàn) hoặc <B>📞 Gọi 115</B>.
          </>,
          <>
            Chỉ người đã <B>bật thông báo</B> mới nhận được SOS, nên hãy bật trước mỗi chuyến.
          </>,
          <>
            Các SOS đang mở hiện ngay trong nút SOS (nút nhấp nháy kèm số). Admin không đi tour vẫn có nút để theo dõi và hỗ trợ, nhưng
            không báo sự cố được.
          </>,
        ],
      },
      {
        icon: "❓",
        title: "Mở lại hướng dẫn này",
        steps: [
          <>
            Bấm nút <B>?</B> ở góc trên Trang chủ, hoặc vào tab <B>Hồ sơ</B> → <B>Hướng dẫn sử dụng</B>.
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
            Ở <B>Trang chủ</B> bấm <B>+ Tạo tour</B>.
          </>,
          <>
            Bắt buộc có <B>ảnh bìa/poster</B>, tên tour và ngày. Ngày kết thúc có thể trùng nhưng không trước ngày bắt đầu.
          </>,
          <>Bỏ trống mô tả thì app tự viết một đoạn mô tả ngắn.</>,
          <>
            Chọn thành viên tham gia, hoặc <B>copy danh sách từ tour trước</B>.
          </>,
          <>
            Thêm khách (người ngoài nhóm): nhập tên, số điện thoại không bắt buộc. VD: <i>hinhnx 0123456789</i>.
          </>,
          <>
            Tour mới luôn có một địa điểm trong trang <B>Đã ghé qua</B>, tự theo tên, ngày kết thúc và người của tour; ảnh khoảnh khắc tự
            vào album của nó.
          </>,
        ],
        notes: [<>Tạo được cả tour đã đi trong quá khứ, để lưu lại chuyến cũ.</>],
      },
      {
        icon: "🛠️",
        title: "Sửa hoặc xoá tour",
        steps: [
          <>
            Vào tour, bấm <B>Sửa</B> ở góc trên.
          </>,
          <>Đổi thông tin, người tham gia, hoặc bổ sung số điện thoại cho khách chưa có.</>,
          <>
            Tour chưa có khoản chi: thêm người nhanh ngay ở <B>Trang chủ</B> bằng nút <B>+ Thêm người</B> dưới thẻ tour, không cần mở trang
            sửa.
          </>,
          <>Xoá tour ở cuối màn sửa, cần nhập mật khẩu của bạn. Không thể hoàn tác.</>,
        ],
        notes: [
          <>
            Tour đã kết thúc thì không còn nút Sửa. Muốn xoá, bấm <B>Xoá tour</B> ở trang tour và nhập mật khẩu.
          </>,
        ],
      },
      {
        icon: "🏍",
        title: "Xếp đội hình",
        steps: [
          <>
            Vào tour, tab <B>Đội hình</B>. Mỗi dòng là một xe: tên bên trái là <B>xế</B>, ô bên phải là <B>người ôm</B>.
          </>,
          <>
            Giữ nút <B>≡</B> ở đầu dòng rồi kéo lên/xuống để đổi thứ tự. Xe trên cùng là <B>🚩 Dẫn đoàn</B>, dưới cùng là{" "}
            <B>🔚 Chốt đoàn</B>.
          </>,
          <>
            Kéo một tên thả vào <B>ô trống bên phải</B> của xe khác để người đó ngồi sau. Không tiện kéo thì <B>chạm vào tên</B> rồi{" "}
            <B>chạm ô trống</B>.
          </>,
          <>
            Bấm <B>✕</B> cạnh người ôm để họ đi xe riêng.
          </>,
          <>
            Xếp xong bấm <B>Lưu đội hình</B> (hoặc <B>Huỷ</B> để bỏ thay đổi).
          </>,
        ],
        notes: [
          <>Trên điện thoại, chạm và giữ một chút rồi mới kéo; vuốt nhanh vẫn là cuộn trang.</>,
          <>Người mới thêm vào tour được xếp ở cuối, đi một mình. Tour đã kết thúc vẫn sửa đội hình được.</>,
        ],
      },
      {
        icon: "🌦",
        title: "Chọn vị trí xem thời tiết",
        steps: [
          <>
            Vào tour sắp diễn ra, bấm <B>🌦 Chọn vị trí để mọi người xem dự báo thời tiết</B>.
          </>,
          <>
            App tìm theo địa điểm của tour; sửa chữ rồi bấm <B>Tìm</B> nếu chưa đúng, bấm <B>xem trên bản đồ</B> để kiểm tra, rồi bấm{" "}
            <B>Chọn</B>.
          </>,
          <>
            Muốn đổi thì bấm <B>Đổi</B> trên thẻ thời tiết.
          </>,
        ],
        notes: [<>Nên chọn xã hoặc điểm cụ thể trên núi: nhiệt độ ở đó có thể thấp hơn thành phố cả chục độ.</>],
      },
      {
        icon: "🗺️",
        title: "Tạo tour từ gợi ý cuối tuần",
        steps: [
          <>
            Ở Trang chủ, dưới câu hỏi <i>“cuối tuần này cậu muốn đi đâu?”</i> có danh sách <B>Mọi người muốn đi</B>.
          </>,
          <>
            Bấm <B>+ Tour</B> ở một gợi ý: form tạo tour điền sẵn tên và địa điểm, ngày thứ 7 – chủ nhật tuần này, và những người đã đồng ý.
          </>,
          <>Thêm ảnh bìa, chỉnh lại nếu cần rồi lưu. Gợi ý đó sẽ ẩn khỏi danh sách.</>,
        ],
        notes: [<>Câu hỏi chỉ hiện khi cuối tuần này chưa có tour nào.</>],
      },
      {
        icon: "🎨",
        title: "Tạo poster và thư mời bằng AI",
        steps: [
          <>
            Vào tour, bấm <B>🎨 Lấy prompt tạo poster</B>: app soạn sẵn yêu cầu cho AI gồm thông tin tour, mô tả và <B>đội hình</B> (ai lái,
            ai ôm, dẫn đoàn, chốt đoàn), phong cách biker, mọi người vẽ dạng <B>người que</B> đơn giản (không vẽ mặt), tên mỗi người hiện
            trên đầu.
          </>,
          <>
            Hoặc bấm <B>💌 Lấy prompt tạo thư mời</B>, chọn <B>Mời cá nhân</B> (nhập tên người) hoặc <B>Mời nhóm</B> (nhập tên nhóm, có thể
            thêm tên từng người cách nhau bằng dấu phẩy), rồi bấm <B>Lấy prompt</B>. Thư mời không kèm đội hình.
          </>,
          <>
            Prompt được <B>copy sẵn</B>: mở ChatGPT, Gemini… và dán vào để AI vẽ. Không copy được thì bấm <B>📋 Copy lại</B>.
          </>,
        ],
        notes: [
          <>
            Xếp <B>Đội hình</B> trước khi lấy prompt poster để AI vẽ đúng thứ tự xe.
          </>,
        ],
      },
      {
        icon: "🙋",
        title: "Duyệt người xin tham gia",
        steps: [
          <>
            Tab <B>Duyệt</B> → <B>Muốn đi / Bổ sung</B> liệt kê người xin tham gia tour sắp diễn ra (nhãn <B>Muốn đi</B>) và người điểm danh
            ở tour đã đi (nhãn <B>Bổ sung</B>).
          </>,
          <>
            Thành viên hiện tên và avatar; người chưa có tài khoản hiện <B>Khách mới</B> kèm số điện thoại để bạn liên hệ.
          </>,
          <>
            Bấm <B>Duyệt</B> để thêm họ vào tour (người ngoài nhóm được thêm làm khách), hoặc <B>Từ chối</B> và ghi lý do nếu muốn.
          </>,
        ],
        notes: [<>Số điện thoại trùng một khách cũ thì app ghi chú, và khi duyệt sẽ dùng lại khách đó chứ không tạo trùng.</>],
      },
      {
        icon: "🏁",
        title: "Xác nhận tour đã kết thúc",
        steps: [
          <>Duyệt hoặc từ chối hết các khoản chi đang chờ của tour trước.</>,
          <>
            Vào tour, bấm <B>🏁 Xác nhận đã kết thúc</B> và nhập mật khẩu.
          </>,
          <>
            Từ lúc này không sửa được thông tin tour, người tham gia và chi phí (đội hình vẫn sửa được); tổng kết hiện <B>✓ Done</B>. Khoảnh
            khắc vẫn đăng được.
          </>,
        ],
        notes: [
          <>Không thể mở lại tour sau khi xác nhận.</>,
          <>
            Riêng tour <B>không có khoản chi nào</B> vẫn bấm <B>Sửa</B> được, để thêm người còn thiếu hoặc sửa thông tin.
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
            Tab <B>Đã ghé qua</B> → <B>+ Thêm</B>: tên địa điểm, ngày, link Google Maps (không bắt buộc).
          </>,
          <>Chọn những thành viên đã ghé, và gõ thêm tên khách nếu có.</>,
          <>
            Bấm <B>Sửa</B> cạnh một địa điểm để đổi thông tin, hoặc xoá ở cuối màn sửa.
          </>,
          <>
            Ô <B>Tour liên kết</B>: chọn tour của địa điểm để album có ảnh khoảnh khắc của tour. Một tour có thể có nhiều điểm; chọn{" "}
            <i>Không thuộc tour nào</i> để bỏ liên kết.
          </>,
        ],
        notes: [
          <>
            Nơi tự tạo cùng tour tự cập nhật theo tour: tên, ngày kết thúc, người tham gia. Khi bạn sửa nó ở đây, nó vẫn thuộc tour nhưng
            giữ đúng như bạn sửa.
          </>,
          <>Xoá tour thì địa điểm tự tạo cùng tour cũng ẩn; địa điểm có thông tin riêng vẫn ở lại, chỉ mất liên kết.</>,
          <>
            Lấy link bản đồ: trong Google Maps bấm <B>Chia sẻ</B> → <B>Sao chép đường liên kết</B>.
          </>,
          <>
            Dán link xong, app tự lấy <B>📍 Vị trí trên bản đồ</B> (hiện ngay dưới ô link, bấm <B>xem</B> để kiểm tra). Không có link hoặc
            app không đọc được thì bấm <B>Chọn</B>, tìm theo tên rồi chọn đúng nơi; có vị trí mà chưa có link thì app tự tạo link.
          </>,
          <>
            Đổi link thì vị trí lấy lại theo link mới; sửa tên, ngày không làm xê dịch ghim. Nơi chưa có vị trí được liệt kê dưới trang{" "}
            <B>🗺 Bản đồ</B> (chỉ admin thấy) để bổ sung.
          </>,
          <>
            Nơi chưa chọn ai sẽ hiện <i>“Quá đông người tham gia, viết không hết được”</i>; nơi có người hiện một câu vui rằng danh sách có
            thể chưa đủ. Nhớ ra ai thì bấm <B>Sửa</B> để thêm.
          </>,
        ],
      },
      {
        icon: "🔗",
        title: "Tour và địa điểm",
        steps: [
          <>
            Trong trang tour có khung <B>📍 Các điểm đã ghé</B>: danh sách điểm của tour, nút <B>📷 Xem album tour</B>, và{" "}
            <B>+ Thêm điểm</B> để thêm điểm mới đã gắn sẵn tour (người tham gia được chọn sẵn).
          </>,
          <>
            Địa điểm chưa có tour có nút <B>+ Tạo tour</B> ở trang Đã ghé qua: form tour điền sẵn tên, ngày, thành viên và khách của địa
            điểm; ảnh bìa để trống sẽ dùng logo. Lưu xong, địa điểm gắn với tour mới.
          </>,
        ],
        notes: [
          <>
            Tour tạo từ địa điểm cũ không tự xác nhận kết thúc, nên ai đi mà chưa có tên vẫn bấm <B>Điểm danh</B> được.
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
            Tab <B>Duyệt</B> → <B>Chi phí</B> liệt kê khoản chi đang chờ của mọi tour (số đỏ trên tab là tổng việc cần duyệt).
          </>,
          <>
            Mỗi khoản có 3 nút: <B>Duyệt</B>, <B>Từ chối vì…</B> (bắt buộc ghi lý do) và <B>Xoá</B>.
          </>,
          <>
            Khoản bị từ chối được trả về tab <B>Chờ duyệt</B> của người tạo để họ sửa hoặc xoá.
          </>,
          <>Duyệt xong khoản cuối cùng, app chuyển sang tab Chi phí của tour.</>,
        ],
      },
      {
        icon: "💸",
        title: "Thêm và sửa khoản chi",
        steps: [
          <>
            Vào tour, tab <B>Chi phí</B>, bấm <B>+ Thêm</B>: nội dung, số tiền, ngày, người trả, cách chia, ảnh hoá đơn.
          </>,
          <>
            Khoản chi admin thêm được <B>duyệt ngay</B>, không cần chờ.
          </>,
          <>Admin sửa hoặc xoá được mọi khoản chi đã duyệt, và xoá được khoản bị từ chối.</>,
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
            Tab <B>Duyệt</B> → <B>Đăng ký thành viên mới</B>.
          </>,
          <>
            Bấm <B>Duyệt</B> hoặc <B>Từ chối</B> từng đăng ký.
          </>,
          <>
            Nếu số điện thoại trùng với một khách cũ, app gợi ý <B>Duyệt và ghép khách</B>.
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
            App tạo mật khẩu tạm và <B>chỉ hiện một lần</B>: gửi ngay cho người đó.
          </>,
          <>Lần đầu đăng nhập, họ sẽ tự hoàn thiện hồ sơ và đặt mật khẩu mới.</>,
        ],
      },
      {
        icon: "⚙️",
        title: "Quản lý một thành viên",
        steps: [
          <>
            Mở hồ sơ thành viên trong tab <B>Thành viên</B>.
          </>,
          <>
            Các thao tác: <B>đặt lại mật khẩu</B> (mật khẩu tạm mới, chỉ hiện một lần), <B>cấp quyền admin</B>, sửa{" "}
            <B>Tham gia Ride or Die từ</B>.
          </>,
          <>
            <B>Xoá thành viên</B>: cần nhập mật khẩu của bạn để xác nhận.
          </>,
        ],
        notes: [<>Chỉ chủ nhóm gỡ được quyền admin của người khác.</>],
      },
      {
        icon: "🔗",
        title: "Ghép khách vào tài khoản thật",
        steps: [
          <>Dùng khi người từng đi tour với tư cách khách nay đã có tài khoản.</>,
          <>
            Mở hồ sơ thành viên → <B>Ghép khách vào tài khoản này</B>. Khách trùng số điện thoại được tô đỏ ở đầu danh sách.
          </>,
          <>Xem trước những tour và khoản chi sẽ chuyển sang, rồi nhập mật khẩu để ghép.</>,
        ],
      },
      {
        icon: "✂️",
        title: "Tách khách đã ghép",
        steps: [
          <>
            Mở hồ sơ thành viên, mục <B>Khách đã ghép vào tài khoản này</B>, bấm <B>Tách</B>.
          </>,
          <>Xem lại những gì được trả về cho khách, nhập mật khẩu để tách.</>,
        ],
        notes: [<>Phần nào đã bị sửa sau khi ghép sẽ được giữ nguyên như hiện tại; app báo trước số chỗ như vậy.</>],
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
            Bật thông báo ở tab <B>Hồ sơ</B> như mọi thành viên.
          </>,
          <>
            Ngoài thông báo chung, admin còn được báo khi: có <B>đăng ký thành viên mới</B>, có <B>khoản chi chờ duyệt</B>, và có{" "}
            <B>người xin tham gia tour</B>. Bấm vào thông báo để mở đúng tab trong <B>Duyệt</B>.
          </>,
        ],
      },
      {
        icon: "🧹",
        title: "Xoá khoảnh khắc không phù hợp",
        steps: [
          <>
            Bấm dấu <B>⋯</B> ở bài bất kỳ → <B>Xoá</B>. Chỉ người đăng mới sửa được bài của họ.
          </>,
        ],
      },
      {
        icon: "↻",
        title: "Làm mới dữ liệu",
        steps: [
          <>
            Thay đổi làm trong app hiện ra ngay. Sửa tay trong Google Sheet thì app tự cập nhật sau tối đa <B>5 phút</B>.
          </>,
          <>
            Muốn thấy ngay: tab <B>Duyệt</B> → bấm <B>↻ Làm mới dữ liệu</B> ở góc trên.
          </>,
        ],
        notes: [<>Đừng bấm liên tục: Google giới hạn số lần đọc mỗi phút.</>],
      },
      {
        icon: "💾",
        title: "Sao lưu dữ liệu",
        steps: [
          <>
            App tự sao lưu toàn bộ dữ liệu mỗi sáng và giữ <B>3 bản mới nhất</B>.
          </>,
          <>
            Đầu tab <B>Duyệt</B> hiện giờ sao lưu gần nhất. Trước khi sửa nhiều thứ, bấm <B>Sao lưu ngay</B> cho chắc.
          </>,
        ],
        notes: [<>Cần lấy lại dữ liệu cũ thì nhờ người quản lý kỹ thuật khôi phục từ bản sao lưu.</>],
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
