/**
 * Shown on the tour page when the admin left the description empty.
 * Display-only (not saved), so writing a real description later simply replaces it.
 */
export function defaultTourDescription(name: string, location: string) {
  const where = location ? ` tại ${location}` : "";
  return (
    `“${name}” là hành trình tiếp theo của anh em Ride or Die${where}. ` +
    "Không cần lịch trình quá cầu kỳ, chỉ cần một chiếc xe được chăm chút kỹ lưỡng, một tinh thần sẵn sàng " +
    "và những người bạn đồng hành đáng tin cậy. Trên mỗi cung đường, chúng ta sẽ cùng nhau vượt qua nắng gió, " +
    "đèo dốc và cả những khúc cua bất ngờ. Hãy giữ khoảng cách an toàn, tuân thủ luật giao thông " +
    "và luôn để ý đến người phía sau, vì không ai bị bỏ lại phía sau. " +
    "Đừng quên ghi lại những khoảnh khắc đẹp nhất để cùng nhau xem lại sau mỗi chuyến đi. " +
    "Hẹn gặp anh em ở điểm tập trung, đúng giờ và đầy năng lượng!"
  );
}
