USE girigiri;

INSERT INTO users (username, password, salt, email, role, avatar) VALUES
('admin', MD5(CONCAT('admin123', 'girigiri')), 'girigiri', 'admin@girigiri.dev', 'admin', ''),
('demo', MD5(CONCAT('demo123', 'girigiri')), 'girigiri', 'demo@girigiri.dev', 'user', ''),
('linxiaoyu', MD5(CONCAT('123456', 'girigiri')), 'girigiri', 'linxiaoyu@girigiri.dev', 'user', '');

INSERT INTO categories (name, icon, sort) VALUES
('知识科普', 'Book', 1),
('生活记录', 'Camera', 2),
('动画影音', 'Play', 3),
('学习教程', 'Code', 4),
('技术前沿', 'Zap', 5),
('城市漫游', 'Map', 6);

INSERT INTO videos (title, description, cover, source_url, m3u8_url, category_id, user_id, views, danmaku_count, location, latitude, longitude) VALUES
('用 Vue3 从零搭建视频社区', '从项目初始化、路由设计到组件拆分，完整记录 girigiri 视频平台的前端搭建过程。', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=640&q=80', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', '/hls/demo/index.m3u8', 4, 1, 12860, 342, '杭州', 30.2741, 120.1551),
('校园里的秋天：一段 4K 城市漫步', '沿着校园林荫路记录深秋的颜色，配合环境声呈现安静而治愈的散步体验。', 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=640&q=80', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', '/hls/demo/index.m3u8', 2, 2, 8542, 156, '南京', 32.0603, 118.7969),
('为什么大型视频网站要把视频切片', '用通俗易懂的方式解释 HLS、DASH 与 m3u8 索引，说明秒开、拖动和自适应码率背后的原理。', 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=640&q=80', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', '/hls/demo/index.m3u8', 1, 1, 23105, 789, '上海', 31.2304, 121.4737),
('手绘动画短片：一颗星星的旅行', '原创手绘风格短片，讲述小星星穿越夜空寻找同伴的温暖故事。', 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=640&q=80', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', '/hls/demo/index.m3u8', 3, 3, 17640, 512, '成都', 30.5728, 104.0668),
('MySQL 订单系统增删改查实战', '以视频平台订单为例，演示 Express 接口、参数化查询、Element Plus 表格与弹窗编辑。', 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=640&q=80', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', '/hls/demo/index.m3u8', 4, 1, 9318, 205, '深圳', 22.5431, 114.0579),
('深夜城市漫游：霓虹与街角', '用稳定器拍摄城市夜景，记录霓虹灯下真实而温柔的城市角落。', 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=640&q=80', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', '/hls/demo/index.m3u8', 6, 2, 6427, 98, '重庆', 29.5630, 106.5516);

INSERT INTO comments (video_id, user_id, content, parent_id, likes) VALUES
(1, 2, 'up 主讲得很清楚，组件拆分那一段反复看了两遍。', 0, 28),
(1, 3, '希望能出一期 Pinia 状态管理的单独视频。', 0, 15),
(3, 2, '终于明白 m3u8 只是索引文件了，感谢科普！', 0, 42),
(5, 3, '订单状态模拟这块很贴近课程作业，收藏了。', 0, 19);

INSERT INTO danmaku (video_id, user_id, content, time_point, color, mode) VALUES
(1, 2, '前端入门首选', 2.5, '#FFFFFF', 'scroll'),
(1, 3, '这里讲得好', 6.0, '#FB7299', 'top'),
(3, 2, 'm3u8 是索引！', 3.2, '#00AEEC', 'scroll'),
(5, 3, 'Element Plus 表格真方便', 4.8, '#FFFFFF', 'bottom');

INSERT INTO orders (order_no, user_id, target_id, type, amount, status, remark) VALUES
('ORD-20261207-0001', 2, 3, 'paid', 12.00, 'paid', '购买《为什么大型视频网站要把视频切片》'),
('ORD-20261207-0002', 2, 1, 'coina', 5.00, 'paid', '给 up 主充电'),
('ORD-20261208-0001', 3, 4, 'vip', 25.00, 'pending', '大会员影视订阅'),
('ORD-20261208-0002', 2, 5, 'paid', 9.90, 'cancelled', '订单演示：已取消');

INSERT INTO interactions (user_id, video_id, type) VALUES
(2, 1, 'like'), (2, 1, 'favorite'), (2, 3, 'like'),
(3, 5, 'favorite'), (3, 4, 'like');
