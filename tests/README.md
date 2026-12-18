# 测试软件开发过程

## 一、测试目标

验证 girigiri 视频平台的工具函数、全部核心接口（认证、视频、评论、弹幕、互动、订单、充电、用户空间）、前端纯逻辑层与浏览器端关键用户流在受控环境下行为正确；并以自动化方式保证"库文件匹配"（`db/` 下的 SQL 脚本与代码引用的表、列保持一致），为实验报告提供可复现的测试证据。

## 二、测试技术

- 测试框架：Vitest 2
- 接口测试：Supertest 7
- 数据库隔离：使用 `vi.mock` 对 `server/db.js` 的 `query` / `getConnection` 打桩，不依赖真实 MySQL
- 会话测试：使用 `request.agent(app)` 保留 express-session Cookie
- 库文件匹配：解析 `db/schema.sql` 的表与列，扫描 `server/**/*.js` 中 SQL 引用做双向比对（`tests/api/schema-match.test.js`）
- 浏览器端到端测试：Playwright（playwright-core）驱动本机 Chrome，覆盖真实上传、转码、播放、弹幕、充电等完整用户流，并用 MySQL 直查做落库对账

## 三、测试文件

| 文件 | 覆盖内容 |
|---|---|
| `unit/utils.test.js` | MD5 加盐、盐值生成、用户脱敏、Excel 工作簿生成与解析 |
| `unit/server-utils.test.js` | 统一响应格式（ok/created/fail）、IP 提取（X-Forwarded-For/IPv6 作用域）、归属地解析（局域网、高德接口 mock、异常兜底） |
| `unit/store-cover.test.js` | 用户 store（登录态、fetchMe 异常兜底、登录/登出/注册）、封面工具（默认兜底图、onCoverError） |
| `api/auth.test.js` | 健康检查、注册、登录、Session 保持、错误密码拦截 |
| `api/orders.test.js` | 未登录拦截、订单分页查询、创建、编辑、删除、统计；状态/类型白名单与负金额校验（回归） |
| `api/videos.test.js` | 分区列表、分页与搜索参数、pageSize 上限、详情与浏览量递增、404 分支、管理员下架（401/403/404/成功）、不存在视频 404（回归） |
| `api/comments.test.js` | 评论列表与排序（含 myLiked 标记）、发表（属地、parentId 数字化、500 字截断）、视频不存在 404、点赞 toggle（comment_likes 写入/取消/计数增减/并发冲突兜底） |
| `api/danmaku.test.js` | 弹幕列表（时间/日期/创建排序）、发送（计数递增、100 字截断）、视频不存在 404、屏蔽词按用户增删查（未登录 401、空词 400、URL 编码中文） |
| `api/interactions.test.js` | 我的互动列表、toggle 幂等（新增/取消）、四种类型、并发唯一键冲突兜底（回归）、其他数据库错误 500 |
| `api/charges.test.js` | 充值统计、参数校验（缺对象/非法金额/给自己充电）、UP 主 404、事务提交（orders+charges 落库）、失败回滚 |
| `api/user-space.test.js` | 用户空间资料统计、关注、粉丝/关注列表、动态发布点赞、合集 CRUD、收藏列表 |
| `api/schema-match.test.js` | **库文件匹配**：schema.sql 15 表定义完整、代码引用的表/列全部存在、无孤儿表、seed 与 migration 与 schema 对齐 |

## 四、执行命令

```bash
npm test
```

Windows 环境如遇到 Vitest 临时文件权限问题，可使用 fork 单进程模式：

```bash
TMPDIR=".tmp" TEMP=".tmp" TMP=".tmp" npm test -- --pool=forks --fileParallelism=false
```

仅运行接口测试：

```bash
npm run test:api
```

数据库初始化（读取 `.env` 凭据，警告：会清空并重建 DB_NAME 库的 13 张表）：

```bash
npm run db:init
```

浏览器端到端测试（需先 `npm run dev` 启动前后端，脚本位于 `.tmp/`，见第五节）：

```bash
node .tmp/e2e-test.mjs      # 完整流程：注册/上传/播放/收藏/搜索/落库对账（78 项检查）
node .tmp/focused-e2e.mjs   # 播放器/弹幕/评论 IP 属地/连播/充电/创作中心（46 项检查）
node .tmp/e2e-phase3.mjs    # 越权与管理端/权限分支/localStorage 持久化/空状态/重复互动/评论点赞 toggle（33 项检查）
```

## 五、测试过程记录

1. 先安装依赖：`npm install`，并通过 `NODE_OPTIONS=--use-system-ca` 解决 `ffmpeg-static` 下载证书问题。
2. 编写工具函数测试，确认密码不同盐值后哈希不同、敏感字段被过滤。
3. 编写认证接口测试，使用 Supertest agent 验证登录态在 `/api/auth/me` 中保持。
4. 编写订单接口测试，用 mock 数据覆盖 CRUD 与统计；验证未登录请求返回 401。
5. 编写用户空间接口测试，覆盖个人主页统计、资料更新、关注、动态发布/点赞、合集创建编辑删除及收藏列表。
6. 补齐视频/评论/弹幕/互动/充电接口测试，沿用 `vi.mock` 模式覆盖权限分支、无效 ID、参数缺失、超长截断、重复操作等边界。
7. 编写库文件匹配测试：解析 `db/schema.sql` 与代码 SQL 引用交叉比对，自动化保障"库文件要匹配"要求。
8. 运行 `npm test`，记录通过数量与失败原因；失败时查看 Vitest 输出定位断言或路由问题。
9. 浏览器 E2E：用 Playwright 驱动真实 Chrome 执行三套脚本，过程中修复了测试脚本自身的选择器问题（弹幕面板默认展开、登录态切换），并记录页面运行错误。

## 六、预期结果

全部用例通过，共 12 个测试文件。实际运行结果：`npm test` 输出 `Test Files 12 passed (12)`、`Tests 119 passed (119)`（分项数量见上表对应文件的用例）。

浏览器 E2E 三套脚本结果：

- `e2e-test.mjs`：`RESULT 78/78 checks passed`
- `focused-e2e.mjs`：`RESULT 46/46 checks passed`
- `e2e-phase3.mjs`：`RESULT 33/33 checks passed`

## 七、导出文件校验结果

使用 `server/utils/export.js` 生成样例文件并校验：

- Excel：`XLSX.read` 回读成功，工作表"订单明细"，2 行订单，字段完整。
- PDF：文件头 `%PDF-`，大小 4037 字节，含 2 个页标记。
- Word：使用 docx skill 的 `validate.py`（Python 3.13 + `PYTHONUTF8=1`）校验，输出 `All validations PASSED!`，段落 0 → 21。

## 八、库文件匹配说明（对应课程要求）

- `db/schema.sql` 与代码引用的 15 张表、全部列名/类型经自动化测试比对一致（`tests/api/schema-match.test.js`）。
- `db/seed.sql` 与 `db/migration.sql` 引用的表和列均在 schema.sql 中定义；migration 仅供旧库增量升级——其中 `ALTER TABLE ... ADD COLUMN` **只可执行一次**（重复执行报 Duplicate column 属正常，说明早已迁移过），`CREATE TABLE IF NOT EXISTS` 语句可重复执行；新装库无需执行本脚本。
- `npm run db:init` 已改为读取 `.env` 凭据（`scripts/db-init.mjs`），不再写死 `root/root`；本机 `girigiri` 账号仅有 `girigiri.*` 权限，无法建库，首次部署需管理员先建库授权（脚本会给出提示）。
- 真实库与 schema.sql 的逐列比对（`.tmp/db-schema-diff.mjs`，只读）结果：15/15 表、全部列与类型无差异。

## 九、测试中发现并修复的问题

| 问题 | 修复位置 | 说明 |
|---|---|---|
| 订单 POST 可被客户端指定任意 status（伪造已支付） | `server/routes/orders.js` | status 白名单 pending/paid/cancelled |
| 订单 PUT 的 type/status 无白名单、金额可为负 | `server/routes/orders.js` | 白名单 + 非负金额校验 |
| 评论/弹幕可发表到不存在的视频（脏数据） | `server/routes/comments.js`、`server/routes/danmaku.js` | INSERT 前校验视频存在，返回 404 |
| 管理员下架不存在的视频仍返回成功 | `server/routes/videos.js` | affectedRows 为 0 时返回 404 |
| 互动 toggle 并发下唯一键冲突导致 500 | `server/routes/interactions.js` | 捕获 ER_DUP_ENTRY 兜底为已激活 |
| 上传视频可挂到不存在的分区 | `server/routes/upload.js` | 切片前校验分区存在 |
| `db/init` 写死 root/root 与 `.env` 凭据不一致 | `package.json`、`scripts/db-init.mjs` | 改为读取 .env，并对库不存在/无权限给出建库授权指引 |
| 评论点赞无用户级去重，同一用户可无限刷赞 | `db/schema.sql`、`db/migration.sql`、`server/routes/comments.js` | 新增 `comment_likes` 表（comment_id+user_id 唯一键），点赞改为 toggle（再点取消），列表带出 `myLiked` 标记，前端按钮高亮已赞 |
| 弹幕屏蔽词 localStorage 全局一份、不按用户隔离 | `db/schema.sql`、`db/migration.sql`、`server/routes/danmaku.js`、`src/api/index.js`、`src/components/DanmakuListPanel.vue` | 新增 `danmaku_blocks` 表与 `/api/danmaku/blocks` 增删查接口；登录用户屏蔽词存数据库（按 user_id 隔离），游客回退 localStorage |

## 十、遗留风险与建议（未改动行为，仅报告）

1. 视频详情每次请求都递增 `views`（刷新即涨播放量），如需按 IP/天去重属于行为变更，建议后续讨论。
2. `server/utils/ip-region.js` 信任 `X-Forwarded-For` 首个值，直连部署时可被伪造属地；置于反向代理后（`app.set('trust proxy', 1)`）风险可控。
3. `db/schema.sql` 未定义外键，删除视频/用户后 comments、danmaku、interactions 等子记录会成为孤儿数据；建议应用层级联清理或引入外键约束。

## 十一、与课程要求对照

- 提供单元测试：Vitest 覆盖核心工具函数与前端 store/封面逻辑。
- 提供接口测试：Supertest 覆盖全部 12 个路由模块中的核心接口与权限分支。
- 提供端到端测试：三套 Playwright 脚本覆盖真实浏览器用户流，共 157 项检查全部通过。
- 提供库文件匹配保障：`tests/api/schema-match.test.js` 自动比对 SQL 脚本与代码引用。
- 提供测试文档：本文件与测试文件随源码一起提交。
