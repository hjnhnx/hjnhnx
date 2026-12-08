# Deploy trip-app lên Vercel

## 1. Đẩy code lên GitHub
```bash
git push -u origin feature/trip-app
```

## 2. Tạo project trên Vercel
1. Vào https://vercel.com/new và đăng nhập bằng GitHub.
2. Import repo `hjnhnx/hjnhnx`.
3. **Root Directory**: chọn `trip-app`. Đây là bước quan trọng nhất, vì repo còn có app khác ở thư mục gốc.
4. Framework Preset: Next.js (Vercel tự nhận ra).

## 3. Environment Variables
Copy từng dòng trong `trip-app/.env.local` sang mục **Settings → Environment Variables** trên Vercel. Chọn đủ 3 môi trường Production, Preview và Development.

| Biến | Ghi chú |
|---|---|
| `GOOGLE_SHEET_ID` | ID của Google Sheet làm DB |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` trong file JSON |
| `GOOGLE_PRIVATE_KEY` | Dán nguyên giá trị kể cả dấu `"` và các ký tự `\n` |
| `AUTH_SECRET` | Chuỗi ngẫu nhiên dài. Nếu đổi, mọi người dùng sẽ bị đăng xuất |
| `CLOUDINARY_CLOUD_NAME` | |
| `CLOUDINARY_API_KEY` | |
| `CLOUDINARY_API_SECRET` | |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Khoá công khai cho thông báo đẩy |
| `VAPID_PRIVATE_KEY` | Khoá bí mật cho thông báo đẩy. Nếu đổi cặp khoá, mọi người phải bật lại thông báo |
| `CRON_SECRET` | Chuỗi ngẫu nhiên; Vercel dùng nó để gọi việc chạy hằng ngày (`/api/cron/daily`) |
| `BACKUP_SHEET_ID` | ID của Google Sheet chứa bản sao lưu (xem mục Sao lưu & khôi phục). Bỏ trống thì không sao lưu |

Bạn có thể dán cả khối nội dung `.env.local` vào ô nhập đầu tiên, Vercel sẽ tự tách thành từng biến.

## 4. Deploy
- Bấm **Deploy**.
- Từ lần sau, mỗi lần push lên GitHub, Vercel sẽ tự deploy:
  - nhánh production (mặc định `main`) được deploy lên domain chính;
  - các nhánh khác được deploy thành link Preview.

## Thông báo đẩy (push notification)
- Không cần đăng ký dịch vụ ngoài: trình duyệt tự dùng máy chủ push của Apple/Google, app ký bằng cặp khoá VAPID ở trên.
- Tạo cặp khoá mới (chỉ khi cần): `npx web-push generate-vapid-keys`.
- File `vercel.json` khai báo cron chạy 1 lần/ngày lúc 01:00 UTC (8h sáng giờ Việt Nam): nhắc sinh nhật, và thứ 5 nhắc "cuối tuần này đi đâu" nếu chưa có tour. Gói Hobby có thể chạy lệch trong vòng 1 tiếng. Xem lịch sử chạy ở **Settings → Cron Jobs**.
- Thông báo chỉ hoạt động trên địa chỉ https (bản Vercel), không dùng được qua địa chỉ dev trong mạng LAN.

## Sao lưu & khôi phục
- Mỗi ngày, cùng lần cron 8h sáng, app chép toàn bộ các bảng sang một file Google Sheet riêng (`BACKUP_SHEET_ID`). Mỗi tab có tên dạng `2026-12-08 08:00 · Users`.
- Chỉ giữ **3 bản mới nhất**; bản cũ hơn tự bị xoá. Tab `Info` ghi lần sao lưu gần nhất.
- Admin xem giờ sao lưu gần nhất và bấm **Sao lưu ngay** ở đầu tab Duyệt. Nếu sao lưu tự động lỗi, super admin nhận thông báo đẩy.
- Chuẩn bị file sao lưu (làm 1 lần):
  1. Tạo một Google Sheet trống bằng tài khoản của bạn (service account không có dung lượng Drive riêng nên không tự tạo file được).
  2. Bấm **Chia sẻ**, thêm email service account (`GOOGLE_SERVICE_ACCOUNT_EMAIL`) với quyền **Người chỉnh sửa**.
  3. Lấy ID trong link (`/spreadsheets/d/<ID>/edit`) điền vào `BACKUP_SHEET_ID`.
- Khôi phục:
  - Cách tay: mở file sao lưu, copy dữ liệu của tab cần lấy lại, dán đè lên tab cùng tên trong Sheet chính.
  - Cách dùng lệnh (chạy trên máy, trong thư mục `trip-app`):
    ```bash
    npm run db:restore                                            # liệt kê các bản sao lưu
    npm run db:restore -- --from "2026-12-08 08:00"               # chạy thử, chưa ghi gì
    npm run db:restore -- --from "2026-12-08 08:00" --table Expenses --yes   # khôi phục 1 bảng
    npm run db:restore -- --from "2026-12-08 08:00" --yes         # khôi phục tất cả
    ```
    Trước khi ghi đè, lệnh tự chép bảng hiện tại sang tab `<Bảng> (trước khôi phục …)` trong file sao lưu, để quay lại được nếu chọn nhầm bản. Các tab này không tự bị xoá, xoá tay khi không cần nữa.
  - Khôi phục xong, vào app bấm **↻ Làm mới dữ liệu** để app đọc lại ngay.

## 5. Cập nhật phiên bản mới
- Merge code vào `main` rồi push: Vercel tự build và deploy.
- Nếu bản mới có thêm bảng hoặc cột trong Google Sheet, chạy `npm run db:init` một lần trên máy (dùng `.env.local`) để tạo tab/tiêu đề cột mới. Lệnh này không đụng tới dữ liệu đang có.

## 6. Sau khi deploy
- Mở domain trên điện thoại, đăng nhập admin, rồi thử: đăng khoảnh khắc có ảnh, thêm khoản chi.
- Xoá hoặc đổi mật khẩu các tài khoản test.

## Khởi tạo DB cho một Sheet mới
```bash
cd trip-app
npm run db:init -- --admin-name "Tên" --admin-phone 0900000000
```
