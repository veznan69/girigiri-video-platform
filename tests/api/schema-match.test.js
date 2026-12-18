// 库文件匹配回归测试：验证 db/ 下的 SQL 脚本与 server 代码引用的表、列保持一致。
// 这是“库文件要匹配”的自动化保障：改库或改代码后跑本用例即可发现漂移。
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('../../', import.meta.url))

function readRelative(rel) {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8')
}

function parseSchema(sqlText) {
  const tables = {}
  const re = /CREATE TABLE (\w+) \(([\s\S]*?)\)\s*ENGINE=/g
  for (const match of sqlText.matchAll(re)) {
    const [, name, body] = match
    const columns = new Set()
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim().replace(/,\s*$/, '')
      if (!line || /^(PRIMARY KEY|INDEX|UNIQUE KEY|KEY|CONSTRAINT)/i.test(line)) continue
      const col = line.match(/^(\w+)\s+/)
      if (col) columns.add(col[1].toLowerCase())
    }
    tables[name.toLowerCase()] = columns
  }
  return tables
}

function listServerFiles(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listServerFiles(full))
    else if (entry.name.endsWith('.js')) out.push(full)
  }
  return out
}

function collectSqlReferences() {
  const serverDir = path.join(rootDir, 'server')
  const tableRefs = new Map() // table -> Set(file)
  const insertCols = [] // { table, cols, file }
  const updateCols = [] // { table, cols, file }
  for (const file of listServerFiles(serverDir)) {
    const text = fs.readFileSync(file, 'utf8')
    const rel = path.relative(rootDir, file)
    for (const m of text.matchAll(/\b(?:from|into|update|join)\s+([a-z_][a-z0-9_]*)/gi)) {
      const table = m[1].toLowerCase()
      if (table === 'select') continue
      if (!tableRefs.has(table)) tableRefs.set(table, new Set())
      tableRefs.get(table).add(rel)
    }
    for (const m of text.matchAll(/insert\s+into\s+([a-z_][a-z0-9_]*)\s*\(([^)]+)\)/gi)) {
      insertCols.push({ table: m[1].toLowerCase(), cols: m[2].split(',').map((c) => c.trim().toLowerCase()), file: rel })
    }
    for (const m of text.matchAll(/update\s+([a-z_][a-z0-9_]*)\s+set\s+([^;]+?)(?:\s+where\s|\s*`|['"`])/gi)) {
      const cols = [...m[2].matchAll(/([a-z_][a-z0-9_]*)\s*=/gi)].map((c) => c[1].toLowerCase())
      updateCols.push({ table: m[1].toLowerCase(), cols, file: rel })
    }
  }
  return { tableRefs, insertCols, updateCols }
}

describe('db/schema.sql 与代码的表级匹配', () => {
  const schema = parseSchema(readRelative('db/schema.sql'))

  it('schema.sql 定义了全部 15 张业务表', () => {
    expect(Object.keys(schema).sort()).toEqual([
      'categories', 'charges', 'collection_items', 'collections', 'comment_likes', 'comments',
      'danmaku', 'danmaku_blocks', 'dynamic_likes', 'dynamics', 'follows', 'interactions',
      'orders', 'users', 'videos'
    ])
  })

  it('代码中引用的每张表都在 schema.sql 中定义', () => {
    const { tableRefs } = collectSqlReferences()
    const unknown = [...tableRefs.keys()].filter((t) => !schema[t])
    expect(unknown, `代码引用了 schema.sql 未定义的表: ${unknown.join(', ')}`).toEqual([])
  })

  it('schema.sql 没有代码从未引用的孤儿表', () => {
    const { tableRefs } = collectSqlReferences()
    const orphans = Object.keys(schema).filter((t) => !tableRefs.has(t))
    expect(orphans, `schema.sql 中未被任何代码引用的表: ${orphans.join(', ')}`).toEqual([])
  })
})

describe('db/schema.sql 与代码的列级匹配', () => {
  const schema = parseSchema(readRelative('db/schema.sql'))

  it('所有 INSERT 语句的列都在对应表中存在', () => {
    const { insertCols } = collectSqlReferences()
    expect(insertCols.length, '应扫描到 INSERT 语句').toBeGreaterThan(0)
    const problems = []
    for (const { table, cols, file } of insertCols) {
      if (!schema[table]) continue
      for (const col of cols) {
        if (!schema[table].has(col)) problems.push(`${file}: INSERT ${table} 引用不存在的列 "${col}"`)
      }
    }
    expect(problems, problems.join('\n')).toEqual([])
  })

  it('所有 UPDATE 语句的列都在对应表中存在', () => {
    const { updateCols } = collectSqlReferences()
    const problems = []
    for (const { table, cols, file } of updateCols) {
      if (!schema[table]) continue
      for (const col of cols) {
        if (!schema[table].has(col)) problems.push(`${file}: UPDATE ${table} 引用不存在的列 "${col}"`)
      }
    }
    expect(problems, problems.join('\n')).toEqual([])
  })
})

describe('db/ 内部文件一致性（seed / migration 对齐 schema）', () => {
  const schema = parseSchema(readRelative('db/schema.sql'))

  it('seed.sql 的 INSERT 列都能在 schema 中找到', () => {
    const seed = readRelative('db/seed.sql')
    const problems = []
    for (const m of seed.matchAll(/insert\s+into\s+([a-z_][a-z0-9_]*)\s*\(([^)]+)\)/gi)) {
      const table = m[1].toLowerCase()
      expect(schema[table], `seed.sql 引用了 schema 未定义的表 ${table}`).toBeTruthy()
      for (const col of m[2].split(',').map((c) => c.trim().toLowerCase())) {
        if (!schema[table].has(col)) problems.push(`seed.sql: INSERT ${table} 引用不存在的列 "${col}"`)
      }
    }
    expect(problems, problems.join('\n')).toEqual([])
  })

  it('migration.sql 的表和列都能在 schema 中找到（新装库已含迁移内容）', () => {
    const migration = readRelative('db/migration.sql')
    const problems = []
    const alterMatch = [...migration.matchAll(/alter\s+table\s+([a-z_][a-z0-9_]*)\s+add\s+column\s+([a-z_][a-z0-9_]*)/gi)]
    expect(alterMatch.length, 'migration.sql 应包含 ADD COLUMN 语句').toBeGreaterThan(0)
    for (const [, table, col] of alterMatch) {
      if (!schema[table.toLowerCase()]?.has(col.toLowerCase())) {
        problems.push(`migration.sql: ALTER ${table} ADD ${col} 在 schema.sql 中不存在`)
      }
    }
    for (const m of migration.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([a-z_][a-z0-9_]*)\s*\(/gi)) {
      expect(schema[m[1].toLowerCase()], `migration.sql 新建的表 ${m[1]} 应已合并进 schema.sql`).toBeTruthy()
    }
    expect(problems, problems.join('\n')).toEqual([])
  })

  it('schema.sql 中 comments.ip_region 与 charges 表已合并（对应 migration.sql 内容）', () => {
    expect(schema.comments.has('ip_region')).toBe(true)
    expect(Object.keys(schema)).toContain('charges')
    expect(schema.charges.has('order_id')).toBe(true)
    expect(schema.charges.has('amount')).toBe(true)
  })
})
