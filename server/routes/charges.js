import timeStamp from 'time-stamp'
import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import { getConnection, query } from '../db.js'
import { ok, created, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const ALLOWED_AMOUNTS = [1, 2, 5, 10, 20, 50, 100]

function run(connection, sql, params = []) {
  return new Promise((resolve, reject) => {
    connection.query(sql, params, (error, rows) => {
      if (error) reject(error)
      else resolve(rows)
    })
  })
}

function toStat(row) {
  return {
    count: Number(row?.count) || 0,
    amount: Number(row?.amount) || 0
  }
}

router.get('/summary', requireAuth, async (req, res, next) => {
  const toUserId = Number(req.query.toUserId || 0)
  if (!toUserId) return fail(res, '缺少充电对象', 400)
  try {
    const [mineRows, receivedRows] = await Promise.all([
      query('SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM charges WHERE from_user_id = ? AND to_user_id = ?', [req.currentUser.id, toUserId]),
      query('SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM charges WHERE to_user_id = ?', [toUserId])
    ])
    return ok(res, {
      mine: toStat(mineRows[0]),
      received: toStat(receivedRows[0])
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  const toUserId = Number(req.body?.toUserId || 0)
  const amount = Number(req.body?.amount || 0)
  if (!toUserId) return fail(res, '缺少充电对象', 400)
  if (!ALLOWED_AMOUNTS.includes(amount)) return fail(res, '请选择有效的充电金额', 400)
  if (toUserId === req.currentUser.id) return fail(res, '不能给自己充电', 400)

  let connection = null
  try {
    const target = await query('SELECT id, username FROM users WHERE id = ?', [toUserId])
    if (!target.length) return fail(res, 'UP 主不存在', 404)

    connection = await getConnection()
    await run(connection, 'START TRANSACTION')

    const orderNo = `CHG-${timeStamp('YYYYMMDDHHmmss')}-${randomBytes(2).toString('hex').toUpperCase()}`
    const remark = `模拟充电给 ${String(target[0].username).slice(0, 30)}`
    const orderResult = await run(
      connection,
      'INSERT INTO orders (order_no, user_id, target_id, type, amount, status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [orderNo, req.currentUser.id, toUserId, 'coina', amount, 'paid', remark]
    )
    const chargeResult = await run(
      connection,
      'INSERT INTO charges (from_user_id, to_user_id, order_id, amount) VALUES (?, ?, ?, ?)',
      [req.currentUser.id, toUserId, orderResult.insertId, amount]
    )

    await run(connection, 'COMMIT')
    const rows = await query('SELECT * FROM charges WHERE id = ?', [chargeResult.insertId])
    return created(res, rows[0], '模拟充电成功')
  } catch (error) {
    if (connection) {
      try { await run(connection, 'ROLLBACK') } catch { /* 回滚失败交由统一错误处理 */ }
    }
    return next(error)
  } finally {
    connection?.release()
  }
})

export default router
