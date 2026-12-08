import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

const demoUser = {
  id: 1,
  username: 'demo',
  password: hashPassword('demo123', 'girigiri'),
  salt: 'girigiri',
  email: 'demo@girigiri.dev',
  role: 'user',
  avatar: '',
  created_at: '2026-12-08 10:00:00'
}

beforeEach(() => query.mockReset())

describe('认证接口', () => {
  it('健康检查返回 ok', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('ok')
  })

  it('注册成功并返回安全用户信息', async () => {
    query.mockImplementation(async (...args) => {
      const sql = String(args[0] || '')
      if (sql.startsWith('SELECT id FROM users')) return []
      if (sql.startsWith('INSERT INTO users')) return { insertId: 7 }
      if (sql.startsWith('SELECT * FROM users')) return [{ ...demoUser, id: 7, username: 'newbie' }]
      return []
    })
    const res = await request(app).post('/api/auth/register').send({ username: 'newbie', password: '123456', email: 'newbie@girigiri.dev' })
    expect(res.status).toBe(201)
    expect(res.body.data.username).toBe('newbie')
    expect(res.body.data).not.toHaveProperty('password')
  })

  it('登录成功并写入 Session', async () => {
    query.mockImplementation(async (...args) => String(args[0] || '').startsWith('SELECT * FROM users') ? [demoUser] : [])
    const agent = request.agent(app)
    const res = await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo123' })
    expect(res.status).toBe(200)
    const me = await agent.get('/api/auth/me')
    expect(me.body.data.username).toBe('demo')
  })

  it('密码错误返回 401', async () => {
    query.mockImplementation(async (...args) => String(args[0] || '').startsWith('SELECT * FROM users') ? [demoUser] : [])
    const res = await request(app).post('/api/auth/login').send({ username: 'demo', password: 'wrong' })
    expect(res.status).toBe(401)
  })
})
