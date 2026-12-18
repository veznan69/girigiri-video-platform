USE girigiri;

-- 仅保留基础用户、分区与关注关系；不再种入共用 /test-sample.mp4 的占位视频。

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

INSERT INTO follows (follower_id, following_id, created_at) VALUES
(2, 1, '2026-12-15 10:20:00'),
(3, 1, '2026-12-16 14:35:00'),
(1, 2, '2026-12-17 09:15:00');
