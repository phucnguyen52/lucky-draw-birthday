-- Chạy 1 LẦN DUY NHẤT trên database lucky_draw đã có (không mất dữ liệu cũ)
USE lucky_draw;

ALTER TABLE prizes    ADD COLUMN description TEXT NULL AFTER name;
ALTER TABLE employees ADD COLUMN confirmed TINYINT NOT NULL DEFAULT 1 AFTER won_at;

CREATE TABLE IF NOT EXISTS backgrounds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  image VARCHAR(255) NOT NULL,
  is_active TINYINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
