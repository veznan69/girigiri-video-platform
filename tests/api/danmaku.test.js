import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

const danmakuRow = { id: 5, video_id: 1, user_id: 1, content: '前方高能', time_point: 3.5, color: '#FFFFFF', mode: 'scroll' }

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

describe('弹幕列表', () => {
  it('缺少 videoId 返回 400', async () => {
    const res = await request(app).get('/api/danmaku')
    expect(res.status).toBe(400)
  })

  it('默认按出现时间排序', async () => {
    query.mockResolvedValue([danmakuRow])
    const res = await request(app).get('/api/danmaku?videoId=1')
    expect(res.status).toBe(200)
    expect(query.mock.calls[0][0]).toContain('time_point ASC')
    expect(query.mock.calls[0][1]).toEqual([1])
  })

  it('合法日期追加过滤条件', async () => {
    query.mockResolvedValue([])
    await request(app).get('/api/danmaku?videoId=1&date=2026-12-18')
    const [sql, params] = query.mock.calls[0]
    expect(String(sql)).toContain('DATE(created_at) = ?')
    expect(params).toEqual([1, '2026-12-18'])
  })

  it('非法日期被忽略', async () => {
    query.mockResolvedValue([])
    await request(app).get('/api/danmaku?videoId=1&date=abc')
    const [sql, params] = query.mock.calls[0]
    expect(String(sql)).not.toContain('DATE(created_at)')
    expect(params).toEqual([1])
  })

  it('sort=created 按创建时间倒序', async () => {
    query.mockResolvedValue([])
    await request(app).get('/api/danmaku?videoId=1&sort=created')
    expect(query.mock.calls[0][0]).toContain('created_at DESC')
  })
})

describe('弹幕屏蔽词（按用户持久化）', () => {
  it('未登录查询屏蔽词返回 401', async () => {
    const res = await request(app).get('/api/danmaku/blocks')
    expect(res.status).toBe(401)
  })

  it('未登录添加屏蔽词返回 401', async () => {
    const res = await request(app).post('/api/danmaku/blocks').send({ word: '广告' })
    expect(res.status).toBe(401)
  })

  it('登录后查询屏蔽词返回列表', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql, params = []) => {
      if (String(sql).startsWith('SELECT word FROM danmaku_blocks')) {
        expect(params).toEqual([7])
        return [{ word: '广告' }, { word: '低俗' }]
      }
      return []
    })
    const res = await agent.get('/api/danmaku/blocks')
    expect(res.status).toBe(200)
    expect(res.body.data.list).toEqual(['广告', '低俗'])
  })

  it('添加屏蔽词写入当前用户记录', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('INSERT IGNORE INTO danmaku_blocks')) { inserts.push(params); return { affectedRows: 1 } }
      if (s.startsWith('SELECT word FROM danmaku_blocks')) return [{ word: '广告' }]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/danmaku/blocks').send({ word: '  广告  ' })
    expect(res.status).toBe(201)
    expect(res.body.message).toBe('屏蔽词已添加')
    expect(res.body.data.list).toEqual(['广告'])
    expect(inserts[0]).toEqual([7, '广告'])
  })

  it('空屏蔽词返回 400', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql) =>
      String(sql).startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : [])
    const res = await agent.post('/api/danmaku/blocks').send({ word: '   ' })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('屏蔽词不能为空')
  })

  it('移除屏蔽词并返回最新列表', async () => {
    const agent = await loginAgent(7)
    const deletes = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('DELETE FROM danmaku_blocks')) { deletes.push(params); return { affectedRows: 1 } }
      if (s.startsWith('SELECT word FROM danmaku_blocks')) return []
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.delete(`/api/danmaku/blocks/${encodeURIComponent('广告')}`)
    expect(res.status).toBe(200)
    expect(res.body.message).toBe('屏蔽词已移除')
    expect(res.body.data.list).toEqual([])
    expect(deletes[0]).toEqual([7, '广告'])
  })
})

describe('发送弹幕', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).post('/api/danmaku').send({ videoId: 1, content: 'hi' })
    expect(res.status).toBe(401)
  })

  it('缺少内容返回 400', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/danmaku').send({ videoId: 1, content: '' })
    expect(res.status).toBe(400)
  })

  it('发送成功并递增视频弹幕计数', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    const countUpdates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return [{ id: 1 }]
      if (s.startsWith('INSERT INTO danmaku')) { inserts.push(params); return { insertId: 5 } }
      if (s.startsWith('UPDATE videos SET danmaku_count')) { countUpdates.push(params); return [] }
      if (s.startsWith('SELECT * FROM danmaku WHERE id')) return [{ ...danmakuRow, user_id: 7 }]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/danmaku').send({ videoId: 1, content: '前方高能', timePoint: 3.5, color: '#FF0000', mode: 'top' })
    expect(res.status).toBe(201)
    expect(res.body.message).toBe('弹幕发送成功')
    expect(inserts[0]).toEqual([1, 7, '前方高能', 3.5, '#FF0000', 'top'])
    expect(countUpdates).toEqual([[1]])
  })

  it('超长弹幕被截断到 100 字', async () => {
    const agent = await loginAgent(7)
    const inserts = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return [{ id: 1 }]
      if (s.startsWith('INSERT INTO danmaku')) { inserts.push(params); return { insertId: 6 } }
      if (s.startsWith('UPDATE videos SET danmaku_count')) return []
      if (s.startsWith('SELECT * FROM danmaku WHERE id')) return [danmakuRow]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    await agent.post('/api/danmaku').send({ videoId: 1, content: 'd'.repeat(150) })
    expect(inserts[0][2]).toHaveLength(100)
  })

  it('视频不存在时发送弹幕返回 404 且不递增计数', async () => {
    const agent = await loginAgent(7)
    const countUpdates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id FROM videos')) return []
      if (s.startsWith('UPDATE videos SET danmaku_count')) { countUpdates.push(params); return [] }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/danmaku').send({ videoId: 9999, content: '对不存在视频的弹幕' })
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('视频不存在')
    expect(countUpdates).toHaveLength(0)
  })
})
