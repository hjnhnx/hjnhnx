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

Bạn có thể dán cả khối nội dung `.env.local` vào ô nhập đầu tiên, Vercel sẽ tự tách thành từng biến.

## 4. Deploy
- Bấm **Deploy**.
- Từ lần sau, mỗi lần push lên GitHub, Vercel sẽ tự deploy:
  - nhánh production (mặc định `main`) được deploy lên domain chính;
  - các nhánh khác được deploy thành link Preview.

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
