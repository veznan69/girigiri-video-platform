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
    const rows = await query('SELECT id, username, avatar, role, bio, banner, created_at FROM users WHERE id = ?', [id])
    if (!rows.length) return fail(res, '用户不存在', 404)

    const [videoRows, commentRows, statRows, recentRows, followRows] = await Promise.all([
      query(`SELECT v.id, v.title, v.description, v.cover, v.views, v.danmaku_count, v.created_at, c.name AS category_name
        FROM videos v LEFT JOIN categories c ON v.category_id = c.id
        WHERE v.user_id = ? ORDER BY v.created_at DESC LIMIT 50`, [id]),
      query(`SELECT c.id, c.content, c.video_id, c.created_at, v.title AS video_title, v.cover AS video_cover
        FROM comments c LEFT JOIN videos v ON c.video_id = v.id
        WHERE c.user_id = ? ORDER BY c.created_at DESC LIMIT 20`, [id]),
      query(`SELECT
        (SELECT COUNT(*) FROM videos WHERE user_id = ?) AS videos,
        (SELECT COUNT(*) FROM comments WHERE user_id = ?) AS comments,
        (SELECT COALESCE(SUM(views), 0) FROM videos WHERE user_id = ?) AS views,
        (SELECT COUNT(*) FROM follows WHERE following_id = ?) AS followers,
        (SELECT COUNT(*) FROM follows WHERE follower_id = ?) AS following,
        (SELECT COUNT(*) FROM interactions i JOIN videos v ON i.video_id = v.id WHERE v.user_id = ? AND i.type = 'like') AS likes`,
      [id, id, id, id, id, id]),
      query(`SELECT i.type, i.created_at, u.id AS user_id, u.username, u.avatar,
        v.id AS video_id, v.title AS video_title, v.cover AS video_cover
        FROM interactions i
        JOIN videos v ON i.video_id = v.id
        JOIN users u ON i.user_id = u.id
        WHERE v.user_id = ? ORDER BY i.created_at DESC LIMIT 12`, [id]),
      req.currentUser && req.currentUser.id !== id
        ? query('SELECT created_at FROM follows WHERE follower_id = ? AND following_id = ?', [req.currentUser.id, id])
        : Promise.resolve([])
    ])

    const source = statRows[0] || {}
    const stats = Object.fromEntries(
      Object.entries(source).map(([key, value]) => [key, Number(value) || 0])
    )
    return ok(res, {
      user: rows[0],
      stats,
      videos: videoRows,
      comments: commentRows,
      recentInteractions: recentRows,
      isFollowing: followRows.length > 0,
      followedAt: followRows[0]?.created_at || null
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id/followers', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query(`SELECT u.id, u.username, u.avatar, u.bio, f.created_at AS followed_at
      FROM follows f JOIN users u ON f.follower_id = u.id
      WHERE f.following_id = ? ORDER BY f.created_at DESC`, [id])
    return ok(res, { list: rows })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id/following', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query(`SELECT u.id, u.username, u.avatar, u.bio, f.created_at AS followed_at
      FROM follows f JOIN users u ON f.following_id = u.id
      WHERE f.follower_id = ? ORDER BY f.created_at DESC`, [id])
    return ok(res, { list: rows })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id/interactions', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query(`SELECT i.id, i.type, i.created_at,
      v.id AS video_id, v.title AS video_title, v.cover AS video_cover, c.name AS category_name
      FROM interactions i
      JOIN videos v ON i.video_id = v.id
      LEFT JOIN categories c ON v.category_id = c.id
      WHERE i.user_id = ? ORDER BY i.created_at DESC LIMIT 50`, [id])
    return ok(res, { list: rows })
  } catch (error) {
    return next(error)
  }
})

router.post('/:id/follow', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const userId = req.currentUser.id
  if (id === userId) return fail(res, '不能关注自己', 400)
  try {
    const target = await query('SELECT id FROM users WHERE id = ?', [id])
    if (!target.length) return fail(res, '用户不存在', 404)
    const exists = await query('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?', [userId, id])
    if (exists.length) return ok(res, { active: true }, '已关注')
    await query('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', [userId, id])
    return ok(res, { active: true }, '关注成功')
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id/follow', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    await query('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [req.currentUser.id, id])
    return ok(res, { active: false }, '已取消关注')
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
  const { email, avatar, bio, banner, role } = req.body || {}
  const textFields = { email, avatar, bio, banner }
  const limits = { email: 100, avatar: 255, bio: 300, banner: 500 }
  try {
    const fields = []
    const values = []
    for (const [key, rawValue] of Object.entries(textFields)) {
      if (rawValue === undefined) continue
      const value = typeof rawValue === 'string' ? rawValue.trim() : ''
      if (value.length > limits[key]) return fail(res, `${key} 长度超出限制`, 400)
      fields.push(`${key} = ?`)
      values.push(value)
    }
    if (role !== undefined && current.role === 'admin') {
      if (!['user', 'admin'].includes(role)) return fail(res, '无效的用户角色', 400)
      fields.push('role = ?')
      values.push(role)
    }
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
