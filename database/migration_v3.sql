-- Chạy 1 LẦN DUY NHẤT (sau migration_v2.sql). Không mất dữ liệu cũ.
USE lucky_draw;

-- Mã dự thưởng + cho phép người chỉ có mã dự thưởng (chưa có mã NV / họ tên)
ALTER TABLE employees
  MODIFY code VARCHAR(50) NULL,
  MODIFY name VARCHAR(150) NULL,
  ADD COLUMN ticket_code VARCHAR(50) NULL AFTER department,
  ADD UNIQUE KEY uq_ticket (ticket_code);

-- Lưu tên file gốc của âm thanh để hiển thị ở trang quản trị
ALTER TABLE sounds ADD COLUMN original_name VARCHAR(255) NULL AFTER file;
