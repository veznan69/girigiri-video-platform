import { Router } from 'express'
import { query } from '../db.js'
import { ok, fail, created } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/', async (req, res, next) => {
  const videoId = Number(req.query.videoId || 0)
  if (!videoId) {
    return fail(res, '缺少 videoId', 400)
  }
  try {
    const rows = await query(`SELECT c.*, u.username, u.avatar
      FROM comments c LEFT JOIN users u ON c.user_id = u.id
      WHERE c.video_id = ? ORDER BY c.likes DESC, c.id DESC LIMIT 200`, [videoId])
    return ok(res, rows)
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  const { videoId, content, parentId = 0 } = req.body || {}
  if (!videoId || !content) {
    return fail(res, '评论内容不能为空', 400)
  }
  try {
    const result = await query(
      'INSERT INTO comments (video_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)',
      [videoId, req.currentUser.id, String(content).slice(0, 500), Number(parentId) || 0]
    )
    const rows = await query(`SELECT c.*, u.username, u.avatar FROM comments c LEFT JOIN users u ON c.user_id=u.id WHERE c.id=?`, [result.insertId])
    return created(res, rows[0], '评论发表成功')
  } catch (error) {
    return next(error)
  }
})

router.post('/:id/like', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  try {
    await query('UPDATE comments SET likes = likes + 1 WHERE id = ?', [id])
    return ok(res, null, '已点赞')
  } catch (error) {
    return next(error)
  }
})

export default router
