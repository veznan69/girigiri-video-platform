import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

vi.mock('../../server/utils/ip-region.js', () => ({
  resolveIpRegion: vi.fn(async () => '局域网')
}))

const commentRow = { id: 9, video_id: 1, user_id: 1, content: '好视频', parent_id: 0, likes: 0, ip_region: '局域网', username: 'demo', avatar: '' }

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

describe('评论列表', () => {
  it('缺少 videoId 返回 400', async () => {
    const res = await request(app).get('/api/comments')
    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
  })

  it('按热度返回评论列表', async () => {
    query.mockResolvedValue([commentRow])
    const res = await request(app).get('/api/comments?videoId=1')
    expect(res.status).toBe(200)
    expect(res.body.data[0].username).toBe('demo')
    expect(query.mock.calls[0][0]).toContain('c.likes DESC')
  })

  it('sort=time 按时间倒序', async () => {
    query.mockResolvedValue([])
    await request(app).get('/api/comments?videoId=1&sort=time')
    expect(query.mock.calls[0][0]).toContain('c.created_at DESC')
  })
})

describe('发表评论', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).post('/api/comments').send({ videoId: 1, content: 'hi' })
    expect(res.status).toBe(401)
  })

  it('缺少内容或 videoId 返回 400', async () => {
    const agent = await loginAgent()
    const res1 = await agent.post('/api/comments').send({ videoId: 1, content: '' })
    const res2 = await agent.post('/api/comments').send({ content: 'hi' })
    expect(res1.status).toBe(400)
    expect(res2.status).toBe(400)
  })

  it('发表成功并写入属地与用户 ID', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return [{ id: 1 }]
      if (s.startsWith('INSERT INTO comments')) { inserts.push(params); return { insertId: 9 } }
      if (s.includes('WHERE c.id=?')) return [{ ...commentRow, user_id: 7 }]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/comments').send({ videoId: 1, content: '好视频', parentId: 0 })
    expect(res.status).toBe(201)
    expect(res.body.message).toBe('评论发表成功')
    expect(inserts[0]).toEqual([1, 7, '好视频', 0, '局域网'])
  })

  it('视频不存在时发表评论返回 404', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return []
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/comments').send({ videoId: 9999, content: '对不存在视频的评论' })
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('视频不存在')
  })

  it('回复时 parentId 以数字写入', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return [{ id: 1 }]
      if (s.startsWith('INSERT INTO comments')) { inserts.push(params); return { insertId: 10 } }
      if (s.includes('WHERE c.id=?')) return [{ ...commentRow, id: 10, parent_id: 9 }]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    await agent.post('/api/comments').send({ videoId: 1, content: '回复', parentId: '9' })
    expect(inserts[0][3]).toBe(9)
  })

  it('超长内容被截断到 500 字', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return [{ id: 1 }]
      if (s.startsWith('INSERT INTO comments')) { inserts.push(params); return { insertId: 11 } }
      if (s.includes('WHERE c.id=?')) return [commentRow]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    await agent.post('/api/comments').send({ videoId: 1, content: 'a'.repeat(600) })
    expect(inserts[0][2]).toHaveLength(500)
  })
})

describe('评论点赞（按用户去重）', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).post('/api/comments/9/like')
    expect(res.status).toBe(401)
  })

  it('评论不存在返回 404', async () => {
    const agent = await loginAgent()
    query.mockImplementation(async (sql) => {
      if (String(sql).startsWith('SELECT id, likes FROM comments')) return []
      return String(sql).startsWith('SELECT * FROM users')
        ? [{ id: 1, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/comments/999/like')
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('评论不存在')
  })

  it('首次点赞：写入 comment_likes 并递增计数', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    const updates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id, likes FROM comments')) return [{ id: 9, likes: 5 }]
      if (s.startsWith('SELECT id FROM comment_likes')) return []
      if (s.startsWith('INSERT INTO comment_likes')) { inserts.push(params); return { insertId: 1 } }
      if (s.startsWith('UPDATE comments SET likes = likes + 1')) { updates.push(params); return [] }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/comments/9/like')
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({ active: true, likes: 6 })
    expect(inserts[0]).toEqual([9, 7])
    expect(updates).toEqual([[9]])
  })

  it('重复点赞：删除记录并递减计数（toggle）', async () => {
    const agent = await loginAgent(7)
    const deletes = []
    const updates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id, likes FROM comments')) return [{ id: 9, likes: 6 }]
      if (s.startsWith('SELECT id FROM comment_likes')) return [{ id: 1 }]
      if (s.startsWith('DELETE FROM comment_likes')) { deletes.push(params); return { affectedRows: 1 } }
      if (s.startsWith('UPDATE comments SET likes = GREATEST')) { updates.push(params); return [] }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/comments/9/like')
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({ active: false, likes: 5 })
    expect(deletes[0]).toEqual([9, 7])
    expect(updates).toEqual([[9]])
  })

  it('并发唯一键冲突时返回已点赞且不重复递增', async () => {
    const agent = await loginAgent(7)
    const updates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id, likes FROM comments')) return [{ id: 9, likes: 6 }]
      if (s.startsWith('SELECT id FROM comment_likes')) return []
      if (s.startsWith('INSERT INTO comment_likes')) {
        const error = new Error('Duplicate entry')
        error.code = 'ER_DUP_ENTRY'
        error.errno = 1062
        throw error
      }
      if (s.startsWith('UPDATE comments SET likes')) { updates.push(params); return [] }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/comments/9/like')
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({ active: true, likes: 6 })
    expect(updates).toHaveLength(0)
  })

  it('列表接口带出当前用户点赞标记 myLiked', async () => {
    query.mockResolvedValue([])
    await request(app).get('/api/comments?videoId=1')
    const [sql, params] = query.mock.calls[0]
    expect(String(sql)).toContain('comment_likes cl')
    expect(String(sql)).toContain('AS myLiked')
    expect(params).toEqual([0, 1])
  })
})
