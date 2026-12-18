import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

const demoVideo = {
  id: 1, title: '测试视频', description: '简介', cover: '/a.jpg', source_url: '/s.mp4', m3u8_url: '/v.m3u8',
  category_id: 1, user_id: 1, views: 5, danmaku_count: 2, location: '', latitude: null, longitude: null,
  created_at: '2026-12-18 10:00:00', uploader: 'demo', category_name: '知识科普'
}

beforeEach(() => query.mockReset())

async function loginAgent(id = 1, role = 'user') {
  const password = hashPassword('demo123', 'girigiri')
  query.mockImplementation(async (...args) =>
    String(args[0] || '').startsWith('SELECT * FROM users')
      ? [{ id, username: 'demo', password, salt: 'girigiri', email: 'd@g.dev', role, avatar: '', created_at: '2026-12-08' }]
      : [])
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo123' })
  if (res.status !== 200) throw new Error(`登录失败: ${res.status}`)
  return agent
}

describe('视频分类', () => {
  it('返回分区列表', async () => {
    query.mockResolvedValue([{ id: 1, name: '知识科普' }])
    const res = await request(app).get('/api/videos/categories')
    expect(res.status).toBe(200)
    expect(res.body.data[0].name).toBe('知识科普')
  })
})

describe('视频列表', () => {
  it('分页返回列表与总数', async () => {
    query.mockImplementation(async (sql) => {
      const s = String(sql)
      if (s.includes('COUNT(*)')) return [{ count: 3 }]
      return [demoVideo]
    })
    const res = await request(app).get('/api/videos?page=2&pageSize=10')
    expect(res.status).toBe(200)
    expect(res.body.data.total).toBe(3)
    expect(res.body.data.page).toBe(2)
    expect(res.body.data.list).toHaveLength(1)
  })

  it('pageSize 超上限被截断为 24', async () => {
    let captured = null
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.includes('LIMIT ? OFFSET ?')) { captured = params; return [] }
      return [{ count: 0 }]
    })
    await request(app).get('/api/videos?pageSize=999')
    expect(captured[captured.length - 2]).toBe(24)
  })

  it('搜索关键词与分区过滤参数正确传递', async () => {
    const calls = []
    query.mockImplementation(async (sql, params = []) => {
      calls.push({ sql: String(sql), params })
      return String(sql).includes('COUNT(*)') ? [{ count: 0 }] : []
    })
    await request(app).get('/api/videos?q=测试&category=生活记录')
    const listCall = calls.find((c) => c.sql.includes('LIMIT ? OFFSET ?'))
    expect(listCall.params[0]).toBe('%测试%')
    expect(listCall.params[3]).toBe('生活记录')
    expect(listCall.sql).toContain('LIKE ?')
  })
})

describe('视频详情', () => {
  it('返回详情并递增浏览量', async () => {
    const viewUpdates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.includes('WHERE v.id = ?')) return [{ ...demoVideo }]
      if (s.startsWith('UPDATE videos SET views')) { viewUpdates.push(params); return [] }
      if (s.includes('id <> ?')) return [{ id: 2, title: '相关' }]
      return []
    })
    const res = await request(app).get('/api/videos/1')
    expect(res.status).toBe(200)
    expect(res.body.data.video.views).toBe(6)
    expect(viewUpdates).toEqual([[1]])
    expect(res.body.data.related).toHaveLength(1)
  })

  it('视频不存在返回 404 且不递增浏览量', async () => {
    const viewUpdates = []
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.includes('WHERE v.id = ?')) return []
      if (s.startsWith('UPDATE videos SET views')) { viewUpdates.push(params); return [] }
      return []
    })
    const res = await request(app).get('/api/videos/999')
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(viewUpdates).toHaveLength(0)
  })
})

describe('视频下架（管理员）', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).delete('/api/videos/1')
    expect(res.status).toBe(401)
  })

  it('普通用户返回 403', async () => {
    const agent = await loginAgent(1, 'user')
    const res = await agent.delete('/api/videos/1')
    expect(res.status).toBe(403)
  })

  it('管理员删除成功并执行 DELETE', async () => {
    const agent = await loginAgent(9, 'admin')
    const deletes = []
    query.mockImplementation(async (sql, params = []) => {
      if (String(sql).startsWith('DELETE FROM videos')) { deletes.push(params); return { affectedRows: 1 } }
      return String(sql).startsWith('SELECT * FROM users') ? [{ id: 9, username: 'admin', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'admin' }] : []
    })
    const res = await agent.delete('/api/videos/1')
    expect(res.status).toBe(200)
    expect(res.body.message).toBe('视频已下架')
    expect(deletes).toEqual([[1]])
  })

  it('管理员下架不存在的视频返回 404', async () => {
    const agent = await loginAgent(9, 'admin')
    query.mockImplementation(async (sql) => {
      if (String(sql).startsWith('DELETE FROM videos')) return { affectedRows: 0 }
      return String(sql).startsWith('SELECT * FROM users') ? [{ id: 9, username: 'admin', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'admin' }] : []
    })
    const res = await agent.delete('/api/videos/999')
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('视频不存在')
  })
})
