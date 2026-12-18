import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

const user = {
  id: 1,
  username: 'demo',
  password: hashPassword('demo123', 'girigiri'),
  salt: 'girigiri',
  email: 'demo@girigiri.dev',
  role: 'user',
  avatar: '',
  created_at: '2026-12-08 10:00:00'
}

const order = {
  id: 5,
  order_no: 'ORD-20261208-0001',
  user_id: 1,
  target_id: 3,
  type: 'paid',
  amount: 12,
  status: 'pending',
  remark: '测试订单',
  created_at: '2026-12-08 10:00:00'
}

function mockDatabase() {
  query.mockImplementation(async (sql) => {
    const text = String(sql)
    if (text.includes('SELECT * FROM users WHERE username')) return [user]
    if (text.includes('COUNT(*) AS count FROM orders')) return [{ count: 1 }]
    if (text.includes('GROUP BY status')) return [{ status: 'paid', count: 1, amount: 12 }]
    if (text.startsWith('INSERT INTO orders')) return { insertId: 5 }
    if (text.startsWith('UPDATE orders') || text.startsWith('DELETE FROM orders')) return []
    if (text.includes('FROM orders')) return [order]
    return []
  })
}

beforeEach(() => {
  query.mockReset()
  mockDatabase()
})

async function loginAgent() {
  const agent = request.agent(app)
  await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo123' })
  return agent
}

describe('订单接口', () => {
  it('未登录访问订单列表返回 401', async () => {
    const res = await request(app).get('/api/orders')
    expect(res.status).toBe(401)
  })

  it('登录后可以分页查询订单', async () => {
    const agent = await loginAgent()
    const res = await agent.get('/api/orders?page=1&pageSize=10')
    expect(res.status).toBe(200)
    expect(res.body.data.list[0].order_no).toBe(order.order_no)
    expect(res.body.data.total).toBe(1)
  })

  it('创建订单返回 201 且带订单号', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/orders').send({ targetId: 3, type: 'paid', amount: 12, remark: '测试订单' })
    expect(res.status).toBe(201)
    expect(res.body.data.order_no).toMatch(/^ORD-/)
  })

  it('创建订单：合法状态白名单可通过', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/orders').send({ targetId: 3, type: 'paid', amount: 12, status: 'paid' })
    expect(res.status).toBe(201)
  })

  it('创建订单：非法状态返回 400', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/orders').send({ targetId: 3, type: 'paid', amount: 12, status: 'done' })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('无效的订单状态')
  })

  it('创建订单：负数金额返回 400', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/orders').send({ targetId: 3, type: 'paid', amount: -5 })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('订单金额无效')
  })

  it('编辑订单：非法类型 / 状态 / 负数金额返回 400', async () => {
    const agent = await loginAgent()
    const res1 = await agent.put('/api/orders/5').send({ type: 'gift' })
    const res2 = await agent.put('/api/orders/5').send({ status: 'done' })
    const res3 = await agent.put('/api/orders/5').send({ amount: -1 })
    expect(res1.status).toBe(400)
    expect(res2.status).toBe(400)
    expect(res3.status).toBe(400)
  })

  it('编辑与删除订单返回成功', async () => {
    const agent = await loginAgent()
    const updated = await agent.put('/api/orders/5').send({ status: 'paid', remark: '已支付' })
    expect(updated.status).toBe(200)
    const removed = await agent.delete('/api/orders/5')
    expect(removed.status).toBe(200)
  })

  it('订单统计接口返回汇总数据', async () => {
    const agent = await loginAgent()
    const res = await agent.get('/api/orders/stats')
    expect(res.status).toBe(200)
    expect(res.body.data.total).toBe(1)
    expect(res.body.data.paid).toBe(1)
  })
})
