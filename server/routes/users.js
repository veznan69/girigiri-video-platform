import { Router } from 'express'
import { query } from '../db.js'
import { ok, fail } from '../utils/response.js'
import { toSafeUser } from '../utils/user.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

const router = Router()

router.get('/', requireAdmin, async (req, res, next) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(50, Number(req.query.pageSize) || 10)
  const offset = (page - 1) * pageSize
  try {
    const rows = await query('SELECT * FROM users ORDER BY id DESC LIMIT ? OFFSET ?', [pageSize, offset])
    const total = await query('SELECT COUNT(*) AS count FROM users')
    return ok(res, { list: rows.map(toSafeUser), total: total[0].count, page, pageSize })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query('SELECT id, username, avatar, role, created_at FROM users WHERE id = ?', [id])
    if (!rows.length) return fail(res, '用户不存在', 404)
    const videos = await query('SELECT id, title, cover, views, created_at FROM videos WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [id])
    const comments = await query(`SELECT c.id, c.content, c.video_id, c.created_at, v.title AS video_title
      FROM comments c LEFT JOIN videos v ON c.video_id = v.id
      WHERE c.user_id = ? ORDER BY c.created_at DESC LIMIT 20`, [id])
    return ok(res, { user: rows[0], videos, comments })
  } catch (error) {
    return next(error)
  }
})

router.put('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const current = req.currentUser
  if (current.id !== id && current.role !== 'admin') {
    return fail(res, '无权修改其他用户', 403)
  }
  const { email, avatar, role } = req.body || {}
  try {
    const fields = []
    const values = []
    if (email !== undefined) { fields.push('email = ?'); values.push(email) }
    if (avatar !== undefined) { fields.push('avatar = ?'); values.push(avatar) }
    if (role !== undefined && current.role === 'admin') { fields.push('role = ?'); values.push(role) }
    if (!fields.length) return fail(res, '没有可更新的字段', 400)
    values.push(id)
    await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values)
    const rows = await query('SELECT * FROM users WHERE id = ?', [id])
    const user = toSafeUser(rows[0])
    if (current.id === id) req.session.user = user
    return ok(res, user, '资料已更新')
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', requireAdmin, async (req, res, next) => {
  const id = Number(req.params.id)
  if (id === req.currentUser.id) {
    return fail(res, '不能删除当前登录账号', 400)
  }
  try {
    await query('DELETE FROM users WHERE id = ?', [id])
    return ok(res, null, '用户已删除')
  } catch (error) {
    return next(error)
  }
})

export default router
