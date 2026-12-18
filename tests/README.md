# 测试软件开发过程

## 一、测试目标

验证 girigiri 视频平台的核心工具函数、认证接口与订单增删改查接口在受控环境下行为正确，为实验报告提供可复现的测试证据。

## 二、测试技术

- 测试框架：Vitest 2
- 接口测试：Supertest 7
- 数据库隔离：使用 `vi.mock` 对 `server/db.js` 的 `query` 方法打桩，不依赖真实 MySQL
- 会话测试：使用 `request.agent(app)` 保留 express-session Cookie

## 三、测试文件

| 文件 | 覆盖内容 |
|---|---|
| `unit/utils.test.js` | MD5 加盐、盐值生成、用户脱敏、Excel 工作簿生成与解析 |
| `api/auth.test.js` | 健康检查、注册、登录、Session 保持、错误密码拦截 |
| `api/orders.test.js` | 未登录拦截、订单分页查询、创建、编辑、删除、统计 |
| `api/user-space.test.js` | 用户空间资料统计、关注、粉丝/关注列表、动态发布点赞、合集 CRUD、收藏列表 |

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

## 五、测试过程记录

1. 先安装依赖：`npm install`，并通过 `NODE_OPTIONS=--use-system-ca` 解决 `ffmpeg-static` 下载证书问题。
2. 编写工具函数测试，确认密码不同盐值后哈希不同、敏感字段被过滤。
3. 编写认证接口测试，使用 Supertest agent 验证登录态在 `/api/auth/me` 中保持。
4. 编写订单接口测试，用 mock 数据覆盖 CRUD 与统计；验证未登录请求返回 401。
5. 编写用户空间接口测试，覆盖个人主页统计、资料更新、关注、动态发布/点赞、合集创建编辑删除及收藏列表。
6. 运行 `npm test`，记录通过数量与失败原因；失败时查看 Vitest 输出定位断言或路由问题。

## 六、预期结果

全部用例通过：工具函数 4 项、认证接口 4 项、订单接口 5 项、用户空间接口 11 项，共 24 项用例。实际运行结果：`Test Files 4 passed (4)`、`Tests 24 passed (24)`。

## 七、导出文件校验结果

使用 `server/utils/export.js` 生成样例文件并校验：

- Excel：`XLSX.read` 回读成功，工作表“订单明细”，2 行订单，字段完整。
- PDF：文件头 `%PDF-`，大小 4037 字节，含 2 个页标记。
- Word：使用 docx skill 的 `validate.py`（Python 3.13 + `PYTHONUTF8=1`）校验，输出 `All validations PASSED!`，段落 0 → 21。

## 八、与课程要求对照

- 提供单元测试：Vitest 覆盖核心工具函数。
- 提供测试软件开发过程：本文件记录技术、步骤、命令与结果。
- 提供测试文档：测试文件与本报告随源码一起提交。
