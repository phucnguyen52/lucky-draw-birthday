# Hệ thống quay số trúng thưởng nội bộ

Cấu trúc:

```
lucky-draw/
├─ database/schema.sql
├─ backend/
│  ├─ config/          # đọc .env, kết nối MySQL
│  ├─ controller/      # nhận request, trả response
│  ├─ middleware/      # xác thực JWT, upload file, xử lý lỗi
│  ├─ model/           # câu lệnh SQL cho từng bảng
│  ├─ router/          # khai báo đường dẫn API
│  ├─ service/         # nghiệp vụ: trao giải, import Excel, sao lưu, tự quay theo giờ
│  ├─ socket/          # Socket.IO (phát sự kiện real-time)
│  └─ server.js
└─ frontend/src/
   ├─ components/Shared/   # Avatar, Person, Reel, Confetti
   ├─ helpers/             # url, time, auth, socket
   ├─ layout/Auth, Main    # khung trang đăng nhập / khung quản trị
   ├─ page/                # Game, Login, Admin (Employees, Prizes, Sounds, System)
   ├─ router/routing.jsx
   ├─ services/            # Services.jsx (gọi API), DrawContext.jsx (dữ liệu real-time)
   ├─ styles/              # game.css, admin.css
   └─ utils/Constants.jsx
```

Đường dẫn: `/` màn hình quay thưởng, `/admin/login` đăng nhập, `/admin/employees|prizes|sounds|system` quản trị.

## Yêu cầu
- Node.js 18 trở lên
- MySQL 8 (hoặc MariaDB 10.5+)

## Bước 1. Tạo database
```bash
mysql -u root -p < database/schema.sql
```
Hoặc mở file `schema.sql` trong MySQL Workbench / phpMyAdmin rồi chạy.

## Bước 2. Cấu hình và chạy backend
```bash
cd backend
cp .env.example .env      # Windows: copy .env.example .env
```
Mở `.env`, sửa `DB_USER`, `DB_PASSWORD` cho đúng MySQL của bạn, đổi `JWT_SECRET` và `ADMIN_PASSWORD`.
```bash
npm install
npm start
```
Thấy dòng `Backend chạy tại http://localhost:4000` là thành công.
Lần chạy đầu tiên, backend tự tạo tài khoản admin theo `ADMIN_USER` / `ADMIN_PASSWORD` (mặc định `admin` / `admin123`).

## Bước 3. Chạy frontend (chế độ phát triển)
```bash
cd frontend
npm install
npm run dev
```
- Màn hình quay thưởng: http://localhost:5173/
- Trang quản trị: http://localhost:5173/admin/login

## Cách 3 phần liên kết với nhau

1. **Frontend → Backend (REST API)**: file `frontend/vite.config.js` có proxy chuyển mọi request
   `/api`, `/uploads`, `/socket.io` sang `http://localhost:4000`. Nếu backend chạy cổng khác, sửa biến `backend` trong file này.
2. **Backend → MySQL**: thông tin kết nối nằm trong `backend/.env` (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. **Real-time (Socket.IO)**: mỗi khi admin thay đổi dữ liệu, backend phát sự kiện `data:changed`;
   khi quay thưởng phát `draw:start` (quay có hiệu ứng) hoặc `draw:manual` (gán thủ công, hiển thị ngay).
   Trang trò chơi và trang admin lắng nghe các sự kiện này trong `frontend/src/api.js` nên tự cập nhật không cần tải lại trang.

Nếu frontend và backend nằm ở địa chỉ khác nhau (ví dụ máy chủ riêng), tạo `frontend/.env` với
`VITE_API_URL=http://IP-MAY-CHU:4000` và điền `CLIENT_ORIGIN=http://dia-chi-frontend` trong `backend/.env`.

## Triển khai thực tế (1 máy chủ, 1 cổng)
```bash
cd frontend && npm run build        # tạo thư mục frontend/dist
cd ../backend && npm start
```
Backend tự phục vụ luôn frontend đã build: mở `http://IP-MAY-CHU:4000/` (màn hình chiếu) và `/admin` (quản trị).
Các máy trong mạng LAN công ty truy cập bằng IP của máy chủ.

## Cách dùng nhanh
1. Đăng nhập `/admin` → tab **Âm thanh**: tải file mp3, chọn âm cho 4 sự kiện.
2. Tab **Giải thưởng**: tạo giải, tải ảnh, chọn tự động/thủ công, số người mỗi lượt, thời lượng quay, giờ bắt đầu (giải tự động sẽ tự quay đúng giờ).
3. Tab **Nhân viên**: import Excel (cột 1 Mã NV, cột 2 Họ tên, cột 3 Bộ phận; bấm "Xuất Excel" để lấy file mẫu), tải ảnh đại diện bằng cách bấm vào ảnh.
4. Mở `/` trên máy chiếu, bấm "Bắt đầu chương trình" (trình duyệt yêu cầu thao tác này mới cho phát âm thanh), rồi bấm "Toàn màn hình".
5. Tới giờ quay: bấm **Quay ngay** ở tab Giải thưởng, hoặc để giải tự động chạy theo giờ. Giải thủ công: chọn người trong danh sách rồi bấm **Công bố**.
6. Gán giải từ dropdown ở tab Nhân viên: kết quả hiện ngay trên màn hình chiếu.

## Đảm bảo công bằng và chính xác
- Chọn ngẫu nhiên bằng `crypto.randomInt` trên server, kết quả được lưu trước khi hiệu ứng chạy xong.
- Mỗi nhân viên chỉ có một cột `prize_id` nên không thể trúng 2 giải.
- Mọi lượt trao giải chạy trong transaction MySQL có khóa dòng (`FOR UPDATE`), nên số giải còn lại luôn đúng dù có nhiều thao tác liên tiếp.
- Danh sách kết quả trên màn hình chiếu chỉ hiện người trúng sau khi hiệu ứng quay kết thúc.

## Sao lưu / khôi phục
- Tab **Hệ thống**: tải file sao lưu JSON hoặc khôi phục từ file.
- Hoặc dùng MySQL: `mysqldump -u root -p lucky_draw > backup.sql`
- Nhớ sao chép thêm thư mục `backend/uploads` (ảnh và âm thanh).

## Phân quyền
Bảng `admins` có cột `role`: `admin` (toàn quyền) và `viewer` (chỉ xem, mọi thao tác thay đổi bị chặn).
Để thêm tài khoản, tạo mật khẩu băm bằng `node -e "console.log(require('bcryptjs').hashSync('matkhau',10))"` (chạy trong thư mục backend) rồi `INSERT` vào bảng `admins`.
