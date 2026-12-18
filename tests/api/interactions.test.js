import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

beforeEach(() => query.mockReset())

async function loginAgent(id = 1) {
  const password = hashPassword('demo123', 'girigiri')
  query.mockImplementation(async (...args) =>
    String(args[0] || '').startsWith('SELECT * FROM users')
      ? [{ id, username: 'demo', password, salt: 'girigiri', email: 'd@g.dev', role: 'user', avatar: '', created_at: '2026-12-08' }]
      : [])
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo123' })
  if (res.status !== 200) throw new Error(`登录失败: ${res.status}`)
  return agent
}

describe('我的互动列表', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).get('/api/interactions/mine')
    expect(res.status).toBe(401)
  })

  it('登录后返回互动列表并关联视频信息', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.includes('FROM interactions i')) {
        expect(params).toEqual([7])
        return [{ id: 1, video_id: 1, type: 'like', title: '测试视频', cover: '/a.jpg' }]
      }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.get('/api/interactions/mine')
    expect(res.status).toBe(200)
    expect(res.body.data.list[0].title).toBe('测试视频')
  })
})

describe('互动 toggle', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).post('/api/interactions/toggle').send({ videoId: 1, type: 'like' })
    expect(res.status).toBe(401)
  })

  it('无效类型或缺少 videoId 返回 400', async () => {
    const agent = await loginAgent()
    const res1 = await agent.post('/api/interactions/toggle').send({ videoId: 1, type: 'hate' })
    const res2 = await agent.post('/api/interactions/toggle').send({ type: 'like' })
    expect(res1.status).toBe(400)
    expect(res2.status).toBe(400)
  })

  it('首次点赞：INSERT 并返回 active=true', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM interactions')) return []
      if (s.startsWith('INSERT INTO interactions')) { inserts.push(params); return { insertId: 1 } }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/interactions/toggle').send({ videoId: 1, type: 'like' })
    expect(res.status).toBe(200)
    expect(res.body.data.active).toBe(true)
    expect(inserts[0]).toEqual([7, 1, 'like'])
  })

  it('再次 toggle：DELETE 并返回 active=false', async () => {
    const agent = await loginAgent(7)
    const deletes = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM interactions')) return [{ id: 3 }]
      if (s.startsWith('DELETE FROM interactions WHERE id')) { deletes.push(params); return { affectedRows: 1 } }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/interactions/toggle').send({ videoId: 1, type: 'favorite' })
    expect(res.status).toBe(200)
    expect(res.body.data.active).toBe(false)
    expect(deletes).toEqual([[3]])
  })

  it('四种类型均被允许', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM interactions')) return []
      if (s.startsWith('INSERT INTO interactions')) return { insertId: 1 }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    for (const type of ['like', 'coin', 'favorite', 'share']) {
      const res = await agent.post('/api/interactions/toggle').send({ videoId: 1, type })
      expect(res.status).toBe(200)
      expect(res.body.data.type).toBe(type)
    }
  })

  it('并发唯一键冲突时兜底返回 active=true', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM interactions')) return []
      if (s.startsWith('INSERT INTO interactions')) {
        const error = new Error('Duplicate entry')
        error.code = 'ER_DUP_ENTRY'
        error.errno = 1062
        throw error
      }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/interactions/toggle').send({ videoId: 1, type: 'coin' })
    expect(res.status).toBe(200)
    expect(res.body.data.active).toBe(true)
  })

  it('其他数据库错误仍返回 500', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM interactions')) return []
      if (s.startsWith('INSERT INTO interactions')) {
        const error = new Error('Lock wait timeout')
        error.code = 'ER_LOCK_WAIT_TIMEOUT'
        throw error
      }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/interactions/toggle').send({ videoId: 1, type: 'like' })
    expect(res.status).toBe(500)
  })
})
