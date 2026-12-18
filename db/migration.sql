-- girigiri 增量迁移：保留现有数据，不重建表
-- 执行方式：mysql -u<user> -p<password> <database> < db/migration.sql
-- 注意：本脚本只能执行一次。重复执行 ALTER TABLE ADD COLUMN 会因列已存在而报错
--       （Duplicate column name 'ip_region'）；报此错说明迁移早已完成，可安全忽略。
--       新装库无需执行本脚本：schema.sql 已包含 ip_region 列与 charges 表。

ALTER TABLE comments
  ADD COLUMN ip_region VARCHAR(64) NOT NULL DEFAULT '未知属地' COMMENT '评论 IP 属地省市' AFTER likes;

CREATE TABLE IF NOT EXISTS charges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_user_id INT NOT NULL COMMENT '充电人',
  to_user_id INT NOT NULL COMMENT '被充电 UP 主',
  order_id INT NOT NULL COMMENT '对应 orders.id',
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_charge_order (order_id),
  INDEX idx_charge_from (from_user_id, to_user_id),
  INDEX idx_charge_to (to_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='模拟充电流水表';

-- 评论点赞记录：实现按用户去重的点赞/取消（CREATE TABLE IF NOT EXISTS 可重复执行）
CREATE TABLE IF NOT EXISTS comment_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  comment_id INT NOT NULL COMMENT '对应 comments.id',
  user_id INT NOT NULL COMMENT '点赞用户',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_comment_like (comment_id, user_id),
  INDEX idx_comment_likes_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论点赞记录表';

-- 弹幕屏蔽词：按用户持久化（CREATE TABLE IF NOT EXISTS 可重复执行）
CREATE TABLE IF NOT EXISTS danmaku_blocks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL COMMENT '所属用户',
  word VARCHAR(50) NOT NULL COMMENT '屏蔽词',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_danmaku_block (user_id, word),
  INDEX idx_danmaku_blocks_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='弹幕屏蔽词表';
