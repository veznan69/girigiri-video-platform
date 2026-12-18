import { Router } from 'express'
import timeStamp from 'time-stamp'
import { randomBytes } from 'node:crypto'
import { query } from '../db.js'
import { ok, created, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

function scopedWhere(user, conditions = []) {
  const where = [...conditions]
  const params = []
  if (user.role !== 'admin') {
    where.push('user_id = ?')
    params.push(user.id)
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params }
}

router.get('/', requireAuth, async (req, res, next) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(50, Number(req.query.pageSize) || 10)
  const offset = (page - 1) * pageSize
  const conditions = []
  const params = []

  if (req.query.type) { conditions.push('type = ?'); params.push(req.query.type) }
  if (req.query.status) { conditions.push('status = ?'); params.push(req.query.status) }
  if (req.query.orderNo) { conditions.push('order_no LIKE ?'); params.push(`%${req.query.orderNo}%`) }

  const scope = scopedWhere(req.currentUser, conditions)
  const allParams = [...scope.params, ...params]

  try {
    const list = await query(`SELECT * FROM orders ${scope.sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...allParams, pageSize, offset])
    const total = await query(`SELECT COUNT(*) AS count FROM orders ${scope.sql}`, scope.params)
    return ok(res, { list, total: total[0].count, page, pageSize })
  } catch (error) {
    return next(error)
  }
})

router.get('/stats', requireAuth, async (req, res, next) => {
  const scope = scopedWhere(req.currentUser)
  try {
    const rows = await query(`SELECT status, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM orders ${scope.sql} GROUP BY status`, scope.params)
    const stats = { total: 0, paid: 0, pending: 0, cancelled: 0, amount: 0 }
    rows.forEach((row) => {
      stats[row.status] = row.count
      stats.total += row.count
      stats.amount += Number(row.amount)
    })
    return ok(res, stats)
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  const { targetId = 0, type = 'paid', amount = 0, status = 'pending', remark = '' } = req.body || {}
  if (!['paid', 'coina', 'vip'].includes(type)) {
    return fail(res, '无效的订单类型', 400)
  }
  if (!['pending', 'paid', 'cancelled'].includes(status)) {
    return fail(res, '无效的订单状态', 400)
  }
  const amountNum = Number(amount)
  if (!Number.isFinite(amountNum) || amountNum < 0) {
    return fail(res, '订单金额无效', 400)
  }
  const orderNo = `ORD-${timeStamp('YYYYMMDDHHmmss')}-${randomBytes(2).toString('hex').toUpperCase()}`
  try {
    const result = await query(
      'INSERT INTO orders (order_no, user_id, target_id, type, amount, status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [orderNo, req.currentUser.id, Number(targetId) || 0, type, amountNum, status, remark]
    )
    const rows = await query('SELECT * FROM orders WHERE id = ?', [result.insertId])
    return created(res, rows[0], '订单创建成功')
  } catch (error) {
    return next(error)
  }
})

router.put('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const { targetId, type, amount, status, remark } = req.body || {}
  try {
    const existing = await query('SELECT * FROM orders WHERE id = ?', [id])
    if (!existing.length) return fail(res, '订单不存在', 404)
    if (existing[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权修改该订单', 403)
    }
    const fields = []
    const values = []
    if (targetId !== undefined) { fields.push('target_id = ?'); values.push(Number(targetId) || 0) }
    if (type !== undefined) {
      if (!['paid', 'coina', 'vip'].includes(type)) return fail(res, '无效的订单类型', 400)
      fields.push('type = ?'); values.push(type)
    }
    if (amount !== undefined) {
      const amountNum = Number(amount)
      if (!Number.isFinite(amountNum) || amountNum < 0) return fail(res, '订单金额无效', 400)
      fields.push('amount = ?'); values.push(amountNum)
    }
    if (status !== undefined) {
      if (!['pending', 'paid', 'cancelled'].includes(status)) return fail(res, '无效的订单状态', 400)
      fields.push('status = ?'); values.push(status)
    }
    if (remark !== undefined) { fields.push('remark = ?'); values.push(remark) }
    if (!fields.length) return fail(res, '没有可更新的字段', 400)
    values.push(id)
    await query(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`, values)
    const rows = await query('SELECT * FROM orders WHERE id = ?', [id])
    return ok(res, rows[0], '订单更新成功')
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const existing = await query('SELECT user_id FROM orders WHERE id = ?', [id])
    if (!existing.length) return fail(res, '订单不存在', 404)
    if (existing[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权删除该订单', 403)
    }
    await query('DELETE FROM orders WHERE id = ?', [id])
    return ok(res, null, '订单已删除')
  } catch (error) {
    return next(error)
  }
})

export default router
