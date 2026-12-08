# girigiri 视频分享平台

Web开发技术综合实训综合项目：Vue 3 + Vite + Element Plus 前端，Express + MySQL 后端，HLS 视频分片播放，订单增删改查与多项第三方功能。

## 一、环境要求

- Node.js 18+（开发环境：v24.15.0）
- MySQL 8（本地默认 `localhost:3306`，用户 `root`，密码 `root`）
- npm（开发环境：11.12.1）
- 无需系统级 FFmpeg：项目使用 `ffmpeg-static` 提供 FFmpeg 6.1.1

## 二、启动步骤

```bash
npm install
cp .env.example .env
# 先初始化数据库（需本机 mysql 客户端在 PATH 中）
npm run db:init
# 开发模式：前端 5173 + 后端 3000
npm run dev
```

生产构建：

```bash
npm run build
npm start
```

前端访问 `http://localhost:5173`，后端 API 为 `http://localhost:3000/api`。

## 三、演示账号

| 账号 | 密码 | 角色 |
|---|---|---|
| admin | admin123 | 管理员 |
| demo | demo123 | 普通用户 |

## 四、主要功能

- 登录注册、Session 会话、登录守卫、管理员入口
- 首页视频流、分区筛选、关键词搜索
- 视频播放、HLS、弹幕、评论、点赞投币收藏
- 用户投稿上传：multiparty 接收，FFmpeg 切片为 m3u8 + ts
- 订单增删改查：付费视频 / 创作者充电 / 大会员影视订阅
- 高德地图占位展示、Excel 导出、PDF 报表、Word 文档生成
- Vitest 单元测试、Supertest 接口测试、测试过程文档

## 五、目录说明

- `src/`：Vue 3 前端
- `server/`：Express 后端、路由、工具、上传与 HLS 产物
- `db/`：数据库建表与种子数据
- `tests/`：单元测试与接口测试
- `ai-records/`：AI 模型、全部 md 输出、修改对照、bug 与交互全过程
- `hls-test/`：早期 HLS 可行性验证资料（参考）

## 六、注意事项

1. `.env` 中的 `AMAP_KEY` 当前为占位值，正式使用高德地图前需替换为真实 Key。
2. 上传视频与 HLS 分片属于运行时产物，已通过 `.gitignore` 排除，不提交入库。
3. `node_modules/`、`dist/` 等库文件与构建产物不提交。
4. 若数据库账号不是 `root/root`，请复制 `.env.example` 为 `.env` 后修改。
