USE girigiri;

INSERT INTO users (username, password, salt, email, role, avatar, bio, banner) VALUES
('admin', MD5(CONCAT('admin123', 'girigiri')), 'girigiri', 'admin@girigiri.dev', 'admin', '', '前端技术爱好者，记录 Vue3 与视频平台的搭建过程。', 'linear-gradient(135deg, #FB7299 0%, #00AEEC 100%)'),
('demo', MD5(CONCAT('demo123', 'girigiri')), 'girigiri', 'demo@girigiri.dev', 'user', '', '用镜头收藏校园、城市与生活中温柔的瞬间。', 'linear-gradient(135deg, #7F7FD5 0%, #86A8E7 50%, #91EAE4 100%)'),
('linxiaoyu', MD5(CONCAT('123456', 'girigiri')), 'girigiri', 'linxiaoyu@girigiri.dev', 'user', '', '手绘动画练习生，正在把想象画成故事。', 'linear-gradient(135deg, #FF9A9E 0%, #FECFEF 100%)');

INSERT INTO categories (name, icon, sort) VALUES
('知识科普', 'Book', 1),
('生活记录', 'Camera', 2),
('动画影音', 'Play', 3),
('学习教程', 'Code', 4),
('技术前沿', 'Zap', 5),
('城市漫游', 'Map', 6);

INSERT INTO videos (title, description, cover, source_url, m3u8_url, category_id, user_id, views, danmaku_count, location, latitude, longitude) VALUES
('用 Vue3 从零搭建视频社区', '从项目初始化、路由设计到组件拆分，完整记录 girigiri 视频平台的前端搭建过程。', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=640&q=80', '/test-sample.mp4', '', 4, 1, 0, 0, '杭州', 30.2741, 120.1551),
('校园里的秋天：一段 4K 城市漫步', '沿着校园林荫路记录深秋的颜色，配合环境声呈现安静而治愈的散步体验。', 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=640&q=80', '/test-sample.mp4', '', 2, 2, 0, 0, '南京', 32.0603, 118.7969),
('为什么大型视频网站要把视频切片', '用通俗易懂的方式解释 HLS、DASH 与 m3u8 索引，说明秒开、拖动和自适应码率背后的原理。', 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=640&q=80', '/test-sample.mp4', '', 1, 1, 0, 0, '上海', 31.2304, 121.4737),
('手绘动画短片：一颗星星的旅行', '原创手绘风格短片，讲述小星星穿越夜空寻找同伴的温暖故事。', 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=640&q=80', '/test-sample.mp4', '', 3, 3, 0, 0, '成都', 30.5728, 104.0668),
('MySQL 订单系统增删改查实战', '以视频平台订单为例，演示 Express 接口、参数化查询、Element Plus 表格与弹窗编辑。', 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=640&q=80', '/test-sample.mp4', '', 4, 1, 0, 0, '深圳', 22.5431, 114.0579),
('深夜城市漫游：霓虹与街角', '用稳定器拍摄城市夜景，记录霓虹灯下真实而温柔的城市角落。', 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=640&q=80', '/test-sample.mp4', '', 6, 2, 0, 0, '重庆', 29.5630, 106.5516);

INSERT INTO orders (order_no, user_id, target_id, type, amount, status, remark) VALUES
('ORD-20261207-0001', 2, 3, 'paid', 12.00, 'paid', '购买《为什么大型视频网站要把视频切片》'),
('ORD-20261207-0002', 2, 1, 'coina', 5.00, 'paid', '给 up 主充电'),
('ORD-20261208-0001', 3, 4, 'vip', 25.00, 'pending', '大会员影视订阅'),
('ORD-20261208-0002', 2, 5, 'paid', 9.90, 'cancelled', '订单演示：已取消');

INSERT INTO follows (follower_id, following_id, created_at) VALUES
(2, 1, '2026-12-15 10:20:00'),
(3, 1, '2026-12-16 14:35:00'),
(1, 2, '2026-12-17 09:15:00');

INSERT INTO dynamics (user_id, content, images, video_id, created_at) VALUES
(1, '《用 Vue3 从零搭建视频社区》已经更新到路由与组件拆分部分，欢迎在评论区交流。', '["https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=640&q=80"]', 1, '2026-12-18 09:30:00'),
(2, '今天整理了这个月的城市漫步素材，夜景部分比想象中更治愈。', '["https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=640&q=80"]', 6, '2026-12-17 20:10:00'),
(1, '用一篇文章讲清楚 HLS、DASH 和 m3u8 的关系，视频切片这期终于剪完了。', '', 3, '2026-12-16 16:45:00'),
(3, '新短片分镜完成，小星星这次会遇见一只住在云里的猫。', '["https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=640&q=80"]', 4, '2026-12-15 11:05:00');

INSERT INTO dynamic_likes (dynamic_id, user_id, created_at) VALUES
(1, 2, '2026-12-18 10:02:00'),
(1, 3, '2026-12-18 10:15:00'),
(2, 1, '2026-12-17 21:00:00');

INSERT INTO collections (user_id, title, description, cover, type, created_at) VALUES
(1, 'Vue3 项目实战', '从项目初始化到视频社区上线的完整系列。', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=640&q=80', 'series', '2026-12-15 08:00:00'),
(1, '技术精选', '后台原理与工程实践相关视频收藏。', 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=640&q=80', 'collection', '2026-12-16 08:00:00'),
(2, '生活与城市', '校园、街道和旅途里的影像记录。', 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=640&q=80', 'collection', '2026-12-17 08:00:00');

INSERT INTO collection_items (collection_id, video_id, sort, created_at) VALUES
(1, 1, 1, '2026-12-15 08:05:00'),
(1, 5, 2, '2026-12-15 08:06:00'),
(2, 3, 1, '2026-12-16 08:05:00'),
(2, 5, 2, '2026-12-16 08:06:00'),
(3, 2, 1, '2026-12-17 08:05:00'),
(3, 6, 2, '2026-12-17 08:06:00');

INSERT INTO interactions (user_id, video_id, type, created_at) VALUES
(1, 2, 'favorite', '2026-12-17 19:30:00'),
(1, 4, 'favorite', '2026-12-18 08:40:00'),
(2, 1, 'favorite', '2026-12-18 09:45:00'),
(2, 1, 'like', '2026-12-18 09:46:00'),
(3, 3, 'favorite', '2026-12-18 11:20:00');

