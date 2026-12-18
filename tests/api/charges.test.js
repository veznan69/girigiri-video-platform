import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query, getConnection } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  const getConnection = vi.fn()
  return { query, getConnection, default: { query, getConnection } }
})

function makeFakeConnection(steps = {}) {
  const log = []
  const fake = {
    query: vi.fn((sql, params, cb) => {
      const s = String(sql)
      log.push(s)
      const handler = steps[s]
      if (handler?.error) return setTimeout(() => cb(new Error(handler.error)), 0)
      const result = handler?.result !== undefined ? handler.result : []
      setTimeout(() => cb(null, result), 0)
    }),
    release: vi.fn(),
    log
  }
  return fake
}

beforeEach(() => {
  query.mockReset()
  getConnection.mockReset()
})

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

describe('充电统计 summary', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).get('/api/charges/summary?toUserId=2')
    expect(res.status).toBe(401)
  })

  it('缺少充电对象返回 400', async () => {
    const agent = await loginAgent()
    const res = await agent.get('/api/charges/summary')
    expect(res.status).toBe(400)
  })

  it('返回我送出的与对方收到的统计', async () => {
    const agent = await loginAgent(7)
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.includes('from_user_id = ?')) {
        expect(params).toEqual([7, 2])
        return [{ count: '2', amount: '15.00' }]
      }
      if (s.includes('WHERE to_user_id = ?')) return [{ count: '9', amount: '100.50' }]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.get('/api/charges/summary?toUserId=2')
    expect(res.status).toBe(200)
    expect(res.body.data.mine).toEqual({ count: 2, amount: 15 })
    expect(res.body.data.received).toEqual({ count: 9, amount: 100.5 })
  })
})

describe('发起充电', () => {
  it('未登录返回 401', async () => {
    const res = await request(app).post('/api/charges').send({ toUserId: 2, amount: 5 })
    expect(res.status).toBe(401)
  })

  it('参数校验：缺少对象 / 非法金额 / 给自己充电均返回 400', async () => {
    const agent = await loginAgent(1)
    const res1 = await agent.post('/api/charges').send({ amount: 5 })
    const res2 = await agent.post('/api/charges').send({ toUserId: 2, amount: 3 })
    const res3 = await agent.post('/api/charges').send({ toUserId: 1, amount: 5 })
    expect(res1.status).toBe(400)
    expect(res2.status).toBe(400)
    expect(res3.status).toBe(400)
    expect(res3.body.message).toBe('不能给自己充电')
  })

  it('UP 主不存在返回 404', async () => {
    const agent = await loginAgent(1)
    query.mockImplementation(async (sql) => {
      if (String(sql).startsWith('SELECT id, username FROM users WHERE id')) return []
      return String(sql).startsWith('SELECT * FROM users')
        ? [{ id: 1, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    const res = await agent.post('/api/charges').send({ toUserId: 999, amount: 5 })
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('UP 主不存在')
  })

  it('充电成功：事务提交并写入 orders 与 charges', async () => {
    const agent = await loginAgent(7)
    const fake = makeFakeConnection({
      'INSERT INTO orders (order_no, user_id, target_id, type, amount, status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)': { result: { insertId: 55 } },
      'INSERT INTO charges (from_user_id, to_user_id, order_id, amount) VALUES (?, ?, ?, ?)': { result: { insertId: 77 } }
    })
    query.mockImplementation(async (sql, params = []) => {
      const s = String(sql)
      if (s.startsWith('SELECT id, username FROM users WHERE id')) return [{ id: 2, username: 'demo2' }]
      if (s.startsWith('SELECT * FROM charges WHERE id')) {
        expect(params).toEqual([77])
        return [{ id: 77, from_user_id: 7, to_user_id: 2, order_id: 55, amount: 5 }]
      }
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    getConnection.mockResolvedValue(fake)

    const res = await agent.post('/api/charges').send({ toUserId: 2, amount: 5 })
    expect(res.status).toBe(201)
    expect(res.body.message).toBe('模拟充电成功')
    expect(res.body.data.order_id).toBe(55)

    const orderInsertIndex = fake.log.findIndex((s) => s.startsWith('INSERT INTO orders'))
    const chargeInsertIndex = fake.log.findIndex((s) => s.startsWith('INSERT INTO charges'))
    expect(fake.log[0]).toBe('START TRANSACTION')
    expect(orderInsertIndex).toBeGreaterThan(0)
    expect(chargeInsertIndex).toBe(orderInsertIndex + 1)
    expect(fake.log[fake.log.length - 1]).toBe('COMMIT')
    expect(fake.release).toHaveBeenCalled()
  })

  it('charges 写入失败时回滚事务并返回 500', async () => {
    const agent = await loginAgent(7)
    const fake = makeFakeConnection({
      'INSERT INTO orders (order_no, user_id, target_id, type, amount, status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)': { result: { insertId: 56 } },
      'INSERT INTO charges (from_user_id, to_user_id, order_id, amount) VALUES (?, ?, ?, ?)': { error: 'dup key' }
    })
    query.mockImplementation(async (sql) => {
      const s = String(sql)
      if (s.startsWith('SELECT id, username FROM users WHERE id')) return [{ id: 2, username: 'demo2' }]
      return s.startsWith('SELECT * FROM users')
        ? [{ id: 7, username: 'demo', password: hashPassword('demo123', 'girigiri'), salt: 'girigiri', role: 'user' }]
        : []
    })
    getConnection.mockResolvedValue(fake)

    const res = await agent.post('/api/charges').send({ toUserId: 2, amount: 10 })
    expect(res.status).toBe(500)
    expect(res.body.success).toBe(false)
    expect(fake.log).toContain('ROLLBACK')
    expect(fake.log).not.toContain('COMMIT')
    expect(fake.release).toHaveBeenCalled()
  })
})
