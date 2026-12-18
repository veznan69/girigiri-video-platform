import { Router } from 'express'
import { query } from '../db.js'
import { ok, fail, created } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'
import { resolveIpRegion } from '../utils/ip-region.js'

const router = Router()

router.get('/', async (req, res, next) => {
  const videoId = Number(req.query.videoId || 0)
  if (!videoId) {
    return fail(res, '缺少 videoId', 400)
  }
  try {
    const sort = String(req.query.sort || 'hot').trim()
    const order = sort === 'time' ? 'c.created_at DESC, c.id DESC' : 'c.likes DESC, c.id DESC'
    const userId = Number(req.currentUser?.id) || 0
    const rows = await query(`SELECT c.*, u.username, u.avatar,
      EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = c.id AND cl.user_id = ?) AS myLiked
      FROM comments c LEFT JOIN users u ON c.user_id = u.id
      WHERE c.video_id = ? ORDER BY ${order} LIMIT 200`, [userId, videoId])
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
    const videoExists = await query('SELECT id FROM videos WHERE id = ?', [videoId])
    if (!videoExists.length) {
      return fail(res, '视频不存在', 404)
    }
    const ipRegion = await resolveIpRegion(req)
    const result = await query(
      'INSERT INTO comments (video_id, user_id, content, parent_id, ip_region) VALUES (?, ?, ?, ?, ?)',
      [videoId, req.currentUser.id, String(content).slice(0, 500), Number(parentId) || 0, ipRegion]
    )
    const rows = await query(`SELECT c.*, u.username, u.avatar FROM comments c LEFT JOIN users u ON c.user_id=u.id WHERE c.id=?`, [result.insertId])
    return created(res, rows[0], '评论发表成功')
  } catch (error) {
    return next(error)
  }
})

router.post('/:id/like', requireAuth, async (req, res, next) => {
  const id = Number(req.params.id)
  const userId = req.currentUser.id
  try {
    const exists = await query('SELECT id, likes FROM comments WHERE id = ?', [id])
    if (!exists.length) {
      return fail(res, '评论不存在', 404)
    }
    const currentLikes = Number(exists[0].likes) || 0
    const liked = await query('SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?', [id, userId])
    if (liked.length) {
      await query('DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?', [id, userId])
      await query('UPDATE comments SET likes = GREATEST(likes - 1, 0) WHERE id = ?', [id])
      return ok(res, { active: false, likes: Math.max(currentLikes - 1, 0) }, '已取消点赞')
    }
    try {
      await query('INSERT INTO comment_likes (comment_id, user_id) VALUES (?, ?)', [id, userId])
    } catch (error) {
      // 并发下两次点赞可能同时通过 SELECT 检查，唯一键冲突时视为已点赞且不重复递增
      if (error && (error.code === 'ER_DUP_ENTRY' || error.errno === 1062)) {
        return ok(res, { active: true, likes: currentLikes }, '已点赞')
      }
      throw error
    }
    await query('UPDATE comments SET likes = likes + 1 WHERE id = ?', [id])
    return ok(res, { active: true, likes: currentLikes + 1 }, '已点赞')
  } catch (error) {
    return next(error)
  }
})

export default router
