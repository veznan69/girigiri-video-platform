import { Router } from 'express'
import { query } from '../db.js'
import { ok, fail } from '../utils/response.js'
import { requireAdmin } from '../middleware/auth.js'

const router = Router()

const baseSelect = `SELECT v.*, u.username AS uploader, c.name AS category_name
  FROM videos v
  LEFT JOIN users u ON v.user_id = u.id
  LEFT JOIN categories c ON v.category_id = c.id`

router.get('/categories', async (_req, res, next) => {
  try {
    const rows = await query('SELECT * FROM categories ORDER BY sort ASC')
    return ok(res, rows)
  } catch (error) {
    return next(error)
  }
})

router.get('/', async (req, res, next) => {
  const { q = '', category = '', sort = 'latest' } = req.query
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(24, Number(req.query.pageSize) || 12)
  const offset = (page - 1) * pageSize
  const conditions = []
  const params = []

  if (q) {
    const keyword = `%${q}%`
    conditions.push('(v.title LIKE ? OR v.description LIKE ? OR u.username LIKE ?)')
    params.push(keyword, keyword, keyword)
  }
  if (category) {
    conditions.push('c.name = ?')
    params.push(category)
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const orderSql = sort === 'views' ? 'v.views DESC'
    : sort === 'danmaku' ? 'v.danmaku_count DESC'
      : 'v.created_at DESC'

  try {
    const list = await query(`${baseSelect} ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`, [...params, pageSize, offset])
    const totalRows = await query(`SELECT COUNT(*) AS count FROM videos v LEFT JOIN users u ON v.user_id=u.id LEFT JOIN categories c ON v.category_id=c.id ${whereSql}`, params)
    return ok(res, { list, total: totalRows[0].count, page, pageSize })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query(`${baseSelect} WHERE v.id = ?`, [id])
    if (!rows.length) {
      return fail(res, '视频不存在', 404)
    }
    await query('UPDATE videos SET views = views + 1 WHERE id = ?', [id])
    const video = rows[0]
    video.views += 1
    const related = await query('SELECT id, title, cover, views, danmaku_count FROM videos WHERE category_id = ? AND id <> ? ORDER BY views DESC LIMIT 6', [video.category_id, id])
    return ok(res, { video, related })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', requireAdmin, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const result = await query('DELETE FROM videos WHERE id = ?', [id])
    if (!result.affectedRows) {
      return fail(res, '视频不存在', 404)
    }
    return ok(res, null, '视频已下架')
  } catch (error) {
    return next(error)
  }
})

export default router
