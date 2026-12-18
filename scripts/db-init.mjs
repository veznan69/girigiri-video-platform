// 数据库初始化脚本：按 .env 凭据对 DB_NAME 指定的库执行 db/schema.sql + db/seed.sql
// 取代旧的 `mysql -uroot -proot < db/schema.sql` 写法（旧写法凭据与 .env 不一致，且依赖本机 mysql CLI）。
//
// 用法：
//   npm run db:init              # 使用 .env 中的 DB_NAME（默认 girigiri）
//   node scripts/db-init.mjs --database=girigiri_test
//
// 警告：schema.sql 会 DROP 并重建全部 13 张表，只用于首次初始化或重置测试库！
// 若 DB_NAME 库不存在且当前账号无 CREATE DATABASE 权限，请先由管理员建库并授权。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const argDb = process.argv.find((arg) => arg.startsWith('--database='))
const targetDb = argDb ? argDb.split('=')[1] : null

const envFile = path.join(rootDir, '.env')
const env = fs.existsSync(envFile)
  ? Object.fromEntries(
      fs.readFileSync(envFile, 'utf8')
        .split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#'))
        .map((line) => { const i = line.indexOf('='); return [line.slice(0, i).trim(), line.slice(i + 1).trim()] })
    )
  : {}

const DB_NAME = targetDb || env.DB_NAME || 'girigiri'

function run(connection, sql) {
  return new Promise((resolve, reject) => {
    connection.query(sql, (error, rows) => (error ? reject(error) : resolve(rows)))
  })
}

function stripTargetDbLines(sqlText) {
  return sqlText
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trim()
      return !(t.startsWith('CREATE DATABASE IF NOT EXISTS') || /^USE\s+\w+;?$/i.test(t))
    })
    .join('\n')
}

const conn = mysql.createConnection({
  host: env.DB_HOST || 'localhost',
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USER || 'root',
  password: env.DB_PASSWORD || '',
  multipleStatements: true,
  charset: 'utf8mb4'
})

try {
  try {
    await run(conn, `USE \`${DB_NAME}\``)
  } catch (error) {
    if (error.code === 'ER_BAD_DB_ERROR' || error.code === 'ER_DBACCESS_DENIED_ERROR') {
      // MySQL 对无权限账号访问不存在的库统一返回 ER_DBACCESS_DENIED_ERROR，两者无法区分
      console.error(`无法访问数据库 ${DB_NAME}：库不存在，或当前账号（${env.DB_USER}）无该库权限。`)
      console.error('请先由管理员建库并授权，例如：')
      console.error(`  CREATE DATABASE ${DB_NAME} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`)
      console.error(`  GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${env.DB_USER || 'girigiri'}'@'localhost';`)
      process.exit(1)
    }
    throw error
  }

  console.log(`开始初始化数据库 ${DB_NAME}（表将被重建，数据清空）...`)
  await run(conn, stripTargetDbLines(fs.readFileSync(path.join(rootDir, 'db/schema.sql'), 'utf8')))
  console.log('schema.sql 执行完成')
  await run(conn, stripTargetDbLines(fs.readFileSync(path.join(rootDir, 'db/seed.sql'), 'utf8')))
  console.log('seed.sql 执行完成')

  const counts = (await run(conn, `SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM follows) AS follows`))[0]
  console.log(`初始化完成：users=${counts.users} categories=${counts.categories} follows=${counts.follows}`)
  console.log('可用账号：admin/admin123（管理员）、demo/demo123、linxiaoyu/123456')
} finally {
  conn.end()
}
