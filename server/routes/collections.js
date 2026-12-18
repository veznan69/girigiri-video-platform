import { Router } from 'express'
import { query } from '../db.js'
import { ok, created, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const allowedTypes = ['collection', 'series']

function parseVideoIds(value) {
  const source = Array.isArray(value) ? value : []
  const ids = source.map((item) => Number(item)).filter((id) => Number.isInteger(id) && id > 0)
  return [...new Set(ids)]
}

async function validateVideoIds(videoIds) {
  if (!videoIds.length) return true
  const placeholders = videoIds.map(() => '?').join(',')
  const rows = await query(`SELECT id FROM videos WHERE id IN (${placeholders})`, videoIds)
  return rows.length === videoIds.length
}

async function replaceItems(collectionId, videoIds) {
  await query('DELETE FROM collection_items WHERE collection_id = ?', [collectionId])
  for (const [index, videoId] of videoIds.entries()) {
    await query('INSERT INTO collection_items (collection_id, video_id, sort) VALUES (?, ?, ?)',
      [collectionId, videoId, index + 1])
  }
}

async function findCollection(id) {
  const rows = await query(`SELECT c.*, u.username, u.avatar,
    (SELECT COUNT(*) FROM collection_items ci WHERE ci.collection_id = c.id) AS item_count
    FROM collections c JOIN users u ON c.user_id = u.id
    WHERE c.id = ?`, [id])
  if (!rows.length) return null
  const videos = await query(`SELECT v.id, v.title, v.cover, v.views, v.danmaku_count, v.created_at,
    cat.name AS category_name, u.username AS uploader, ci.sort, ci.created_at AS added_at
    FROM collection_items ci
    JOIN videos v ON ci.video_id = v.id
    LEFT JOIN categories cat ON v.category_id = cat.id
    LEFT JOIN users u ON v.user_id = u.id
    WHERE ci.collection_id = ?
    ORDER BY ci.sort ASC, ci.created_at ASC`, [id])
  return { ...rows[0], videos }
}

router.get('/favorites/:userId', async (req, res, next) => {
  const userId = Number(req.params.userId)
  try {
    const rows = await query(`SELECT i.created_at AS favorited_at, v.id, v.title, v.cover, v.views,
      v.danmaku_count, v.created_at, cat.name AS category_name, u.username AS uploader
      FROM interactions i
      JOIN videos v ON i.video_id = v.id
      LEFT JOIN categories cat ON v.category_id = cat.id
      LEFT JOIN users u ON v.user_id = u.id
      WHERE i.user_id = ? AND i.type = 'favorite'
      ORDER BY i.created_at DESC`, [userId])
    return ok(res, { list: rows })
  } catch (error) {
    return next(error)
  }
})

router.get('/', async (req, res, next) => {
  const userId = Number(req.query.userId) || null
  const whereSql = userId ? 'WHERE c.user_id = ?' : ''
  try {
    const rows = await query(`SELECT c.*, u.username, u.avatar,
      (SELECT COUNT(*) FROM collection_items ci WHERE ci.collection_id = c.id) AS item_count
      FROM collections c JOIN users u ON c.user_id = u.id
      ${whereSql}
      ORDER BY c.created_at DESC`, userId ? [userId] : [])
    return ok(res, { list: rows })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const item = await findCollection(id)
    if (!item) return fail(res, '合集不存在', 404)
    return ok(res, item)
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
  if (!title || title.length > 100) return fail(res, '合集名称需在 1 到 100 字之间', 400)
  const type = allowedTypes.includes(req.body?.type) ? req.body.type : 'collection'
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : ''
  const cover = typeof req.body?.cover === 'string' ? req.body.cover.trim() : ''
  const videoIds = parseVideoIds(req.body?.videoIds)
  try {
    if (!(await validateVideoIds(videoIds))) return fail(res, '合集包含不存在的视频', 400)
    const result = await query(
      'INSERT INTO collections (user_id, title, description, cover, type) VALUES (?, ?, ?, ?, ?)',
      [req.currentUser.id, title, description, cover, type]
    )
    await replaceItems(result.insertId, videoIds)
    return created(res, await findCollection(result.insertId), '合集已创建')
  } catch (error) {
    return next(error)
  }
})

router.put('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query('SELECT user_id FROM collections WHERE id = ?', [id])
    if (!rows.length) return fail(res, '合集不存在', 404)
    if (rows[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权编辑其他用户的合集', 403)
    }
    const fields = []
    const values = []
    if (req.body?.title !== undefined) {
      const title = typeof req.body.title === 'string' ? req.body.title.trim() : ''
      if (!title || title.length > 100) return fail(res, '合集名称需在 1 到 100 字之间', 400)
      fields.push('title = ?')
      values.push(title)
    }
    if (req.body?.description !== undefined) {
      fields.push('description = ?')
      values.push(typeof req.body.description === 'string' ? req.body.description.trim() : '')
    }
    if (req.body?.cover !== undefined) {
      fields.push('cover = ?')
      values.push(typeof req.body.cover === 'string' ? req.body.cover.trim() : '')
    }
    if (req.body?.type !== undefined) {
      if (!allowedTypes.includes(req.body.type)) return fail(res, '无效的合集类型', 400)
      fields.push('type = ?')
      values.push(req.body.type)
    }
    const videoIds = req.body?.videoIds === undefined ? null : parseVideoIds(req.body.videoIds)
    if (videoIds && !(await validateVideoIds(videoIds))) return fail(res, '合集包含不存在的视频', 400)
    if (!fields.length && !videoIds) return fail(res, '没有可更新的字段', 400)
    if (fields.length) {
      await query(`UPDATE collections SET ${fields.join(', ')} WHERE id = ?`, [...values, id])
    }
    if (videoIds) await replaceItems(id, videoIds)
    return ok(res, await findCollection(id), '合集已更新')
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    const rows = await query('SELECT user_id FROM collections WHERE id = ?', [id])
    if (!rows.length) return fail(res, '合集不存在', 404)
    if (rows[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权删除其他用户的合集', 403)
    }
    await query('DELETE FROM collection_items WHERE collection_id = ?', [id])
    await query('DELETE FROM collections WHERE id = ?', [id])
    return ok(res, null, '合集已删除')
  } catch (error) {
    return next(error)
  }
})

router.post('/:id/videos', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const videoId = Number(req.body?.videoId)
  if (!videoId) return fail(res, '请选择视频', 400)
  try {
    const rows = await query('SELECT user_id FROM collections WHERE id = ?', [id])
    if (!rows.length) return fail(res, '合集不存在', 404)
    if (rows[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权编辑其他用户的合集', 403)
    }
    const videos = await query('SELECT id FROM videos WHERE id = ?', [videoId])
    if (!videos.length) return fail(res, '视频不存在', 400)
    const exists = await query('SELECT id FROM collection_items WHERE collection_id = ? AND video_id = ?', [id, videoId])
    if (exists.length) return ok(res, null, '视频已在合集中')
    const sortRows = await query('SELECT COALESCE(MAX(sort), 0) AS max_sort FROM collection_items WHERE collection_id = ?', [id])
    await query('INSERT INTO collection_items (collection_id, video_id, sort) VALUES (?, ?, ?)',
      [id, videoId, Number(sortRows[0]?.max_sort) + 1])
    return created(res, await findCollection(id), '已添加到合集')
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id/videos/:videoId', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const videoId = Number(req.params.videoId)
  try {
    const rows = await query('SELECT user_id FROM collections WHERE id = ?', [id])
    if (!rows.length) return fail(res, '合集不存在', 404)
    if (rows[0].user_id !== req.currentUser.id && req.currentUser.role !== 'admin') {
      return fail(res, '无权编辑其他用户的合集', 403)
    }
    await query('DELETE FROM collection_items WHERE collection_id = ? AND video_id = ?', [id, videoId])
    return ok(res, await findCollection(id), '已从合集移除')
  } catch (error) {
    return next(error)
  }
})

export default router
