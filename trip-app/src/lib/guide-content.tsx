import type { ReactNode } from "react";

/** One guide topic: a title and numbered steps, plus optional notes. */
export type Topic = { icon: string; title: string; steps: ReactNode[]; notes?: ReactNode[] };
export type Section = { title: string; topics: Topic[] };

const B = ({ children }: { children: ReactNode }) => <b className="text-ink">{children}</b>;

/* ------------------------------ not logged in ------------------------------ */

export const VISITOR: Section[] = [
  {
    title: "Xem chuyến đi",
    topics: [
      {
        icon: "🏍️",
        title: "Xem các tour của nhóm",
        steps: [
          <>Tab <B>Trang chủ</B> liệt kê các tour, mới nhất ở trên, kèm ảnh khoảnh khắc mới nhất.</>,
          <>Bấm vào một tour để xem ảnh bìa (bấm vào ảnh để phóng to), người tham gia và các khoảnh khắc.</>,
        ],
        notes: [<>Chi phí và tổng kết của tour chỉ hiện khi đã đăng nhập.</>],
      },
      {
        icon: "📸",
        title: "Xem khoảnh khắc",
        steps: [
          <>Tab <B>Khoảnh khắc</B> trộn ảnh của mọi tour. Cuộn xuống để tải thêm.</>,
          <>Gõ vào ô tìm kiếm (nội dung, người đăng, tên tour) hoặc chọn tag tour để lọc.</>,
          <>Bấm vào ảnh để xem toàn màn hình, vuốt để chuyển ảnh.</>,
        ],
      },
    ],
  },
  {
    title: "Tài khoản",
    topics: [
      {
        icon: "📝",
        title: "Đăng ký thành viên",
        steps: [
          <>Bấm <B>Đăng nhập</B> ở thanh dưới, rồi chọn <B>Đăng ký</B>.</>,
          <>Điền tên, số điện thoại, ngày sinh, ảnh đại diện và đặt mật khẩu (ít nhất 6 ký tự).</>,
          <>Gửi đăng ký và chờ admin duyệt. Được duyệt rồi mới đăng nhập được.</>,
        ],
        notes: [<>Nếu bạn từng đi tour với tư cách khách, admin có thể ghép lịch sử tour và chi phí đó vào tài khoản mới.</>],
      },
      {
        icon: "🔑",
        title: "Đăng nhập",
        steps: [
          <>Bấm <B>Đăng nhập</B>, nhập số điện thoại và mật khẩu.</>,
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
          <>Tab <B>Trang chủ</B> liệt kê các tour. Bấm vào một tour để xem chi tiết.</>,
          <>Trong tour có 3 tab: <B>Khoảnh khắc</B>, <B>Chi phí</B> và <B>Tổng kết</B>.</>,
          <>Bấm vào avatar người tham gia để xem hồ sơ của họ.</>,
        ],
        notes: [<>Tour có nhãn <B>🏁 Đã kết thúc</B> đã được admin chốt: chi phí không đổi được nữa, nhưng vẫn đăng khoảnh khắc được.</>],
      },
    ],
  },
  {
    title: "Khoảnh khắc",
    topics: [
      {
        icon: "📸",
        title: "Đăng khoảnh khắc",
        steps: [
          <>Vào tour bạn tham gia, tab <B>Khoảnh khắc</B>, bấm <B>📸 Đăng khoảnh khắc</B>.</>,
          <>Chọn tối đa 10 ảnh và viết vài dòng nếu muốn.</>,
          <>Chờ ảnh tải xong rồi bấm <B>Đăng</B>.</>,
        ],
        notes: [<>Chỉ người có tên trong tour mới đăng được khoảnh khắc của tour đó.</>],
      },
      {
        icon: "✏️",
        title: "Sửa hoặc xoá khoảnh khắc của bạn",
        steps: [
          <>Bấm dấu <B>⋯</B> ở góc bài của bạn.</>,
          <>Chọn <B>Sửa</B> để đổi nội dung, thêm hoặc bớt ảnh; hoặc <B>Xoá</B> để xoá hẳn bài và ảnh.</>,
        ],
      },
      {
        icon: "🔎",
        title: "Tìm khoảnh khắc",
        steps: [
          <>Tab <B>Khoảnh khắc</B> trộn ảnh của mọi tour. Cuộn xuống để tải thêm.</>,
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
          <>Vào tour bạn tham gia, tab <B>Chi phí</B>, bấm <B>+ Thêm</B>.</>,
          <>Nhập nội dung, số tiền, ngày, người đã trả tiền.</>,
          <>Chọn <B>chia đều tất cả</B> hoặc tự chọn những người cùng chịu. Có thể kèm ảnh hoá đơn.</>,
          <>Lưu lại. Khoản chi sẽ <B>chờ admin duyệt</B> rồi mới được tính vào tổng kết.</>,
        ],
      },
      {
        icon: "⏳",
        title: "Theo dõi khoản chi chờ duyệt",
        steps: [
          <>Tab <B>Chờ duyệt</B> ở thanh dưới liệt kê các khoản chi bạn đã thêm mà chưa được duyệt.</>,
          <>Khoản <B>bị từ chối</B> nằm trên cùng kèm lý do; số đỏ trên tab là số khoản bị từ chối.</>,
          <>Bấm <B>Sửa</B> để chỉnh rồi lưu, khoản chi được gửi duyệt lại. Hoặc bấm <B>Xoá</B> nếu không cần nữa.</>,
        ],
        notes: [<>Khoản chi đã được duyệt thì chỉ admin sửa được. Thấy sai, hãy báo admin.</>],
      },
      {
        icon: "🧾",
        title: "Xem tổng kết",
        steps: [
          <>Vào tour, tab <B>Tổng kết</B>.</>,
          <>Mỗi người đã trả tiền có một bảng riêng: ai cần chuyển cho họ bao nhiêu.</>,
          <>Số tiền là tạm tính cho tới khi admin xác nhận tour đã kết thúc, khi đó mỗi bảng hiện <B>✓ Done</B>.</>,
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
          <>Tab <B>Thành viên</B> liệt kê cả nhóm, có ô tìm kiếm.</>,
          <>Người có sinh nhật trong tháng được nhắc ở đầu danh sách và có 🎂 cạnh tên.</>,
          <>Bấm vào một người để xem số điện thoại, ngày sinh và mạng xã hội.</>,
        ],
      },
      {
        icon: "🙂",
        title: "Hồ sơ của bạn",
        steps: [
          <>Tab <B>Hồ sơ</B> → <B>Sửa thông tin cá nhân</B>: đổi ảnh đại diện, tên, ngày sinh, mạng xã hội.</>,
          <><B>Đổi mật khẩu</B>: nhập mật khẩu hiện tại và mật khẩu mới.</>,
          <><B>Đăng xuất</B> ở cuối trang Hồ sơ.</>,
        ],
        notes: [<>Quên mật khẩu: nhờ admin đặt lại, admin sẽ gửi bạn mật khẩu tạm mới.</>],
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
          <>Ở <B>Trang chủ</B> bấm <B>+ Tạo tour</B>.</>,
          <>Bắt buộc có <B>ảnh bìa/poster</B>, tên tour và ngày. Ngày bắt đầu không được ở quá khứ; ngày kết thúc có thể trùng nhưng không trước ngày bắt đầu.</>,
          <>Bỏ trống mô tả thì app tự viết một đoạn mô tả ngắn.</>,
          <>Chọn thành viên tham gia, hoặc <B>copy danh sách từ tour trước</B>.</>,
          <>Thêm khách (người ngoài nhóm): nhập tên, số điện thoại không bắt buộc. VD: <i>hinhnx 0123456789</i>.</>,
        ],
      },
      {
        icon: "🛠️",
        title: "Sửa hoặc xoá tour",
        steps: [
          <>Vào tour, bấm <B>Sửa</B> ở góc trên.</>,
          <>Đổi thông tin, người tham gia, hoặc bổ sung số điện thoại cho khách chưa có.</>,
          <>Xoá tour ở cuối màn sửa, cần nhập mật khẩu của bạn. Không thể hoàn tác.</>,
        ],
      },
      {
        icon: "🏁",
        title: "Xác nhận tour đã kết thúc",
        steps: [
          <>Duyệt hoặc từ chối hết các khoản chi đang chờ của tour trước.</>,
          <>Vào tour, bấm <B>🏁 Xác nhận đã kết thúc</B> và nhập mật khẩu.</>,
          <>Từ lúc này không đổi được người tham gia và chi phí; tổng kết hiện <B>✓ Done</B>. Khoảnh khắc vẫn đăng được.</>,
        ],
        notes: [<>Không thể mở lại tour sau khi xác nhận.</>],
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
          <>Tab <B>Duyệt</B> → <B>Chi phí</B> liệt kê khoản chi đang chờ của mọi tour (số đỏ trên tab là tổng việc cần duyệt).</>,
          <>Mỗi khoản có 3 nút: <B>Duyệt</B>, <B>Từ chối vì…</B> (bắt buộc ghi lý do) và <B>Xoá</B>.</>,
          <>Khoản bị từ chối được trả về tab <B>Chờ duyệt</B> của người tạo để họ sửa hoặc xoá.</>,
          <>Duyệt xong khoản cuối cùng, app chuyển sang tab Chi phí của tour.</>,
        ],
      },
      {
        icon: "💸",
        title: "Thêm và sửa khoản chi",
        steps: [
          <>Vào tour, tab <B>Chi phí</B>, bấm <B>+ Thêm</B>: nội dung, số tiền, ngày, người trả, cách chia, ảnh hoá đơn.</>,
          <>Khoản chi admin thêm được <B>duyệt ngay</B>, không cần chờ.</>,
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
          <>Tab <B>Duyệt</B> → <B>Đăng ký thành viên mới</B>.</>,
          <>Bấm <B>Duyệt</B> hoặc <B>Từ chối</B> từng đăng ký.</>,
          <>Nếu số điện thoại trùng với một khách cũ, app gợi ý <B>Duyệt và ghép khách</B>.</>,
        ],
      },
      {
        icon: "➕",
        title: "Thêm thành viên",
        steps: [
          <>Tab <B>Thành viên</B> → <B>+ Thêm</B>, nhập tên và số điện thoại.</>,
          <>App tạo mật khẩu tạm và <B>chỉ hiện một lần</B>: gửi ngay cho người đó.</>,
          <>Lần đầu đăng nhập, họ sẽ tự hoàn thiện hồ sơ và đặt mật khẩu mới.</>,
        ],
      },
      {
        icon: "⚙️",
        title: "Quản lý một thành viên",
        steps: [
          <>Mở hồ sơ thành viên trong tab <B>Thành viên</B>.</>,
          <>Các thao tác: <B>đặt lại mật khẩu</B> (mật khẩu tạm mới, chỉ hiện một lần), <B>cấp quyền admin</B>, <B>xoá thành viên</B>, sửa <B>Tham gia Ride or Die từ</B>.</>,
        ],
        notes: [<>Chỉ chủ nhóm gỡ được quyền admin của người khác.</>],
      },
      {
        icon: "🔗",
        title: "Ghép khách vào tài khoản thật",
        steps: [
          <>Dùng khi người từng đi tour với tư cách khách nay đã có tài khoản.</>,
          <>Mở hồ sơ thành viên → <B>Ghép khách vào tài khoản này</B>. Khách trùng số điện thoại được tô đỏ ở đầu danh sách.</>,
          <>Xem trước những tour và khoản chi sẽ chuyển sang, rồi nhập mật khẩu để ghép.</>,
        ],
      },
      {
        icon: "✂️",
        title: "Tách khách đã ghép",
        steps: [
          <>Mở hồ sơ thành viên, mục <B>Khách đã ghép vào tài khoản này</B>, bấm <B>Tách</B>.</>,
          <>Xem lại những gì được trả về cho khách, nhập mật khẩu để tách.</>,
        ],
        notes: [<>Phần nào đã bị sửa sau khi ghép sẽ được giữ nguyên như hiện tại; app báo trước số chỗ như vậy.</>],
      },
    ],
  },
  {
    title: "Khoảnh khắc",
    topics: [
      {
        icon: "🧹",
        title: "Xoá khoảnh khắc không phù hợp",
        steps: [<>Bấm dấu <B>⋯</B> ở bài bất kỳ → <B>Xoá</B>. Chỉ người đăng mới sửa được bài của họ.</>],
      },
    ],
  },
];

/** Things every logged-in user does; admins get these after their own sections. */
export const MEMBER_FOR_ADMIN = MEMBER.map((s) => ({
  ...s,
  // Admins have no "Chờ duyệt" tab: their entries are approved at once.
  topics: s.topics.filter((t) => t.title !== "Theo dõi khoản chi chờ duyệt" && t.title !== "Thêm khoản chi"),
})).filter((s) => s.topics.length > 0);
