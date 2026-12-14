CREATE DATABASE IF NOT EXISTS lucky_draw CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lucky_draw;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('admin','viewer') NOT NULL DEFAULT 'admin'
);

CREATE TABLE IF NOT EXISTS sounds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  file VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prizes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT NULL,                         -- giải thưởng bao gồm những gì
  image VARCHAR(255) NULL,
  mode ENUM('auto','manual') NOT NULL DEFAULT 'auto',
  total_qty INT NOT NULL DEFAULT 1,
  per_draw INT NOT NULL DEFAULT 1,
  start_time DATETIME NULL,
  spin_duration INT NOT NULL DEFAULT 8,          -- giây
  sound_id INT NULL,
  triggered TINYINT NOT NULL DEFAULT 0,          -- đã tự quay theo lịch chưa
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_prize_sound FOREIGN KEY (sound_id) REFERENCES sounds(id) ON DELETE SET NULL
);

-- Mỗi nhân viên chỉ có 1 cột prize_id => không thể trúng nhiều giải
CREATE TABLE IF NOT EXISTS employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NULL UNIQUE,                  -- mã nhân viên (có thể trống nếu chỉ có mã dự thưởng)
  name VARCHAR(150) NULL,
  department VARCHAR(150) NULL,
  ticket_code VARCHAR(50) NULL,                  -- mã dự thưởng
  avatar VARCHAR(255) NULL,
  prize_id INT NULL,
  won_at DATETIME NULL,
  confirmed TINYINT NOT NULL DEFAULT 1,          -- 0 = vừa quay, chờ Xác nhận / Bỏ qua
  CONSTRAINT fk_emp_prize FOREIGN KEY (prize_id) REFERENCES prizes(id) ON DELETE SET NULL,
  UNIQUE KEY uq_ticket (ticket_code),
  INDEX idx_emp_prize (prize_id)
);

CREATE TABLE IF NOT EXISTS backgrounds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  image VARCHAR(255) NOT NULL,
  is_active TINYINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- sound_start, sound_spin, sound_result, sound_end => id file âm thanh
CREATE TABLE IF NOT EXISTS settings (
  k VARCHAR(50) PRIMARY KEY,
  v VARCHAR(255) NULL
);
