import { Router } from 'express'
import { query } from '../db.js'
import { ok, created, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

function toImageArray(value) {
  if (typeof value !== 'string' || !value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function serializeImages(value) {
  let images = value
  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images)
      images = Array.isArray(parsed) ? parsed : [images]
    } catch {
      images = images ? [images] : []
    }
  }
  if (!Array.isArray(images)) return '[]'
  return JSON.stringify(images.filter((item) => typeof item === 'string').slice(0, 9))
}

function formatDynamic(row) {
  if (!row) return null
  return {
    ...row,
    images: toImageArray(row.images),
    like_count: Number(row.like_count) || 0,
    liked: Boolean(row.liked)
  }
}

async function findDynamics(whereSql, params, currentUser) {
  const likeExpr = currentUser
    ? 'EXISTS(SELECT 1 FROM dynamic_likes dl WHERE dl.dynamic_id = d.id AND dl.user_id = ?) AS liked'
    : '0 AS liked'
  const listParams = []
  if (currentUser) listParams.push(currentUser.id)
  listParams.push(...params)
  const rows = await query(`SELECT d.*, u.username, u.avatar,
    (SELECT COUNT(*) FROM dynamic_likes dl2 WHERE dl2.dynamic_id = d.id) AS like_count,
    ${likeExpr}, v.title AS video_title, v.cover AS video_cover
    FROM dynamics d
    JOIN users u ON d.user_id = u.id
    LEFT JOIN videos v ON d.video_id = v.id
    ${whereSql}
    ORDER BY d.created_at DESC
    LIMIT ? OFFSET ?`, listParams)
  return rows.map(formatDynamic)
}

async function findDynamic(id, currentUser) {
  const rows = await findDynamics('WHERE d.id = ?', [id], currentUser)
  return rows[0] || null
}

router.get('/', async (req, res, next) => {
  const userId = Number(req.query.userId) || null
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(50, Number(req.query.pageSize) || 20)
  const offset = (page - 1) * pageSize
  const whereSql = userId ? 'WHERE d.user_id = ?' : ''
  try {
    const countSql = userId ? 'SELECT COUNT(*) AS count FROM dynamics WHERE user_id = ?' : 'SELECT COUNT(*) AS count FROM dynamics'
    const countRows = await query(countSql, userId ? [userId] : [])
    const list = await findDynamics(whereSql, userId ? [userId, pageSize, offset] : [pageSize, offset], req.currentUser)
    return ok(res, { list, total: Number(countRows[0]?.count) || 0, page, pageSize })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const row = await findDynamic(id, req.currentUser)
    if (!row) return fail(res, '动态不存在', 404)
    return ok(res, row)
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
  if (!content || content.length > 1000) return fail(res, '动态内容需在 1 到 1000 字之间', 400)
  const videoId = Number(req.body?.videoId) || null
  try {
    if (videoId) {
      const videos = await query('SELECT id FROM videos WHERE id = ?', [videoId])
      if (!videos.length) return fail(res, '关联视频不存在', 400)
    }
    const result = await query(
      'INSERT INTO dynamics (user_id, content, images, video_id) VALUES (?, ?, ?, ?)',
      [req.currentUser.id, content, serializeImages(req.body?.images), videoId]
    )
    const row = await findDynamic(result.insertId, req.currentUser)
    return created(res, row, '动态发布成功')
  } catch (error) {
    return next(error)
  }
})

router.put('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : ''
  if (!content || content.length > 1000) return fail(res, '动态内容需在 1 到 1000 字之间', 400)
  const videoId = Number(req.body?.videoId) || null
  try {
    const rows = await query('SELECT user_id FROM dynamics WHERE id = ?', [id])
    if (!rows.length) return fail(res, '动态不存在', 404)
    if (rows[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权编辑其他用户的动态', 403)
    }
    if (videoId) {
      const videos = await query('SELECT id FROM videos WHERE id = ?', [videoId])
      if (!videos.length) return fail(res, '关联视频不存在', 400)
    }
    await query('UPDATE dynamics SET content = ?, images = ?, video_id = ? WHERE id = ?',
      [content, serializeImages(req.body?.images), videoId, id])
    const row = await findDynamic(id, req.currentUser)
    return ok(res, row, '动态已更新')
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query('SELECT user_id FROM dynamics WHERE id = ?', [id])
    if (!rows.length) return fail(res, '动态不存在', 404)
    if (rows[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权删除其他用户的动态', 403)
    }
    await query('DELETE FROM dynamic_likes WHERE dynamic_id = ?', [id])
    await query('DELETE FROM dynamics WHERE id = ?', [id])
    return ok(res, null, '动态已删除')
  } catch (error) {
    return next(error)
  }
})

router.post('/:id/like', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const userId = req.currentUser.id
  try {
    const rows = await query('SELECT id FROM dynamics WHERE id = ?', [id])
    if (!rows.length) return fail(res, '动态不存在', 404)
    const liked = await query('SELECT id FROM dynamic_likes WHERE dynamic_id = ? AND user_id = ?', [id, userId])
    if (liked.length) {
      await query('DELETE FROM dynamic_likes WHERE id = ?', [liked[0].id])
    } else {
      await query('INSERT INTO dynamic_likes (dynamic_id, user_id) VALUES (?, ?)', [id, userId])
    }
    const detail = await findDynamic(id, req.currentUser)
    return ok(res, { liked: detail.liked, like_count: detail.like_count }, liked.length ? '已取消点赞' : '点赞成功')
  } catch (error) {
    return next(error)
  }
})

export default router
