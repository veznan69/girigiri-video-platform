-- girigiri 视频分享平台数据库结构
-- 字符集 utf8mb4，所有业务表建立必要索引
CREATE DATABASE IF NOT EXISTS girigiri DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE girigiri;

DROP TABLE IF EXISTS dynamic_likes;
DROP TABLE IF EXISTS collection_items;
DROP TABLE IF EXISTS collections;
DROP TABLE IF EXISTS dynamics;
DROP TABLE IF EXISTS follows;
DROP TABLE IF EXISTS interactions;
DROP TABLE IF EXISTS danmaku_blocks;
DROP TABLE IF EXISTS danmaku;
DROP TABLE IF EXISTS comment_likes;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS charges;
DROP TABLE IF EXISTS videos;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE COMMENT '登录用户名',
  password VARCHAR(64) NOT NULL COMMENT 'MD5(password + salt)',
  salt VARCHAR(32) NOT NULL DEFAULT 'girigiri' COMMENT '密码盐',
  email VARCHAR(100) NOT NULL DEFAULT '',
  role VARCHAR(16) NOT NULL DEFAULT 'user' COMMENT 'user 或 admin',
  avatar VARCHAR(255) NOT NULL DEFAULT '',
  bio VARCHAR(300) NOT NULL DEFAULT '' COMMENT '个人简介',
  banner VARCHAR(500) NOT NULL DEFAULT '' COMMENT '空间横幅图片地址',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE COMMENT '分区名称',
  icon VARCHAR(100) NOT NULL DEFAULT '',
  sort INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='视频分区表';

CREATE TABLE videos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL COMMENT '视频标题',
  description TEXT COMMENT '视频简介',
  cover VARCHAR(255) NOT NULL DEFAULT '' COMMENT '封面地址',
  source_url VARCHAR(255) NOT NULL DEFAULT '' COMMENT '原始视频地址',
  m3u8_url VARCHAR(255) NOT NULL DEFAULT '' COMMENT 'HLS 索引地址',
  category_id INT NOT NULL DEFAULT 1,
  user_id INT NOT NULL DEFAULT 1,
  views INT NOT NULL DEFAULT 0,
  danmaku_count INT NOT NULL DEFAULT 0,
  location VARCHAR(100) NOT NULL DEFAULT '',
  latitude DECIMAL(10,7) DEFAULT NULL,
  longitude DECIMAL(10,7) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_videos_category (category_id),
  INDEX idx_videos_user (user_id),
  INDEX idx_videos_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='视频表';

CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  video_id INT NOT NULL,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  parent_id INT NOT NULL DEFAULT 0 COMMENT '0 表示顶层评论',
  likes INT NOT NULL DEFAULT 0,
  ip_region VARCHAR(64) NOT NULL DEFAULT '未知属地' COMMENT '评论 IP 属地省市',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_comments_video (video_id),
  INDEX idx_comments_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论表';

CREATE TABLE comment_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  comment_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_comment_like (comment_id, user_id),
  INDEX idx_comment_likes_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论点赞记录表';

CREATE TABLE danmaku (
  id INT AUTO_INCREMENT PRIMARY KEY,
  video_id INT NOT NULL,
  user_id INT NOT NULL,
  content VARCHAR(100) NOT NULL,
  time_point DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT '出现时间（秒）',
  color VARCHAR(16) NOT NULL DEFAULT '#FFFFFF',
  mode VARCHAR(16) NOT NULL DEFAULT 'scroll' COMMENT 'scroll/top/bottom',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_danmaku_video (video_id, time_point)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='弹幕表';

CREATE TABLE danmaku_blocks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  word VARCHAR(50) NOT NULL COMMENT '屏蔽词',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_danmaku_block (user_id, word),
  INDEX idx_danmaku_blocks_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='弹幕屏蔽词表';

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(64) NOT NULL UNIQUE COMMENT '订单号',
  user_id INT NOT NULL,
  target_id INT NOT NULL DEFAULT 0 COMMENT '视频 ID 或活动 ID',
  type VARCHAR(16) NOT NULL COMMENT 'paid/coina/vip',
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' COMMENT 'pending/paid/cancelled',
  remark VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单表';

CREATE TABLE charges (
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

CREATE TABLE interactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  video_id INT NOT NULL,
  type VARCHAR(16) NOT NULL COMMENT 'like/coin/favorite/share',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_interaction (user_id, video_id, type),
  INDEX idx_interactions_video (video_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户互动表';

CREATE TABLE follows (
  id INT AUTO_INCREMENT PRIMARY KEY,
  follower_id INT NOT NULL COMMENT '关注者',
  following_id INT NOT NULL COMMENT '被关注者',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_follow (follower_id, following_id),
  INDEX idx_follows_following (following_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户关注关系表';

CREATE TABLE dynamics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  images TEXT NOT NULL COMMENT '图片地址，JSON 数组字符串',
  video_id INT DEFAULT NULL COMMENT '关联视频 ID',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_dynamics_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户动态表';

CREATE TABLE dynamic_likes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dynamic_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_dynamic_like (dynamic_id, user_id),
  INDEX idx_dynamic_likes_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='动态点赞表';

CREATE TABLE collections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(100) NOT NULL COMMENT '合集或系列名称',
  description TEXT NOT NULL COMMENT '合集简介',
  cover VARCHAR(255) NOT NULL DEFAULT '' COMMENT '合集封面',
  type VARCHAR(16) NOT NULL DEFAULT 'collection' COMMENT 'collection 收藏夹 / series 视频系列',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_collections_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='合集与系列表';

CREATE TABLE collection_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  collection_id INT NOT NULL,
  video_id INT NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_collection_item (collection_id, video_id),
  INDEX idx_collection_items_video (video_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='合集视频条目表';
