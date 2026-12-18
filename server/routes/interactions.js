import { Router } from 'express'
import { query } from '../db.js'
import { ok, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const allowedTypes = ['like', 'coin', 'favorite', 'share']

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const rows = await query(`SELECT i.*, v.title, v.cover
      FROM interactions i LEFT JOIN videos v ON i.video_id = v.id
      WHERE i.user_id = ? ORDER BY i.created_at DESC LIMIT 200`, [req.currentUser.id])
    return ok(res, { list: rows })
  } catch (error) {
    return next(error)
  }
})

router.post('/toggle', requireAuth, async (req, res, next) => {
  const { videoId, type } = req.body || {}
  if (!videoId || !allowedTypes.includes(type)) {
    return fail(res, '无效的互动类型', 400)
  }
  const userId = req.currentUser.id
  try {
    const exists = await query('SELECT id FROM interactions WHERE user_id=? AND video_id=? AND type=?', [userId, videoId, type])
    if (exists.length) {
      await query('DELETE FROM interactions WHERE id = ?', [exists[0].id])
      return ok(res, { active: false, type }, '已取消')
    }
    await query('INSERT INTO interactions (user_id, video_id, type) VALUES (?, ?, ?)', [userId, videoId, type])
      .catch((error) => {
        // 并发下两次 toggle 可能同时通过 SELECT 检查，唯一键兜底视为已激活
        if (error && (error.code === 'ER_DUP_ENTRY' || error.errno === 1062)) return null
        throw error
      })
    return ok(res, { active: true, type }, '操作成功')
  } catch (error) {
    return next(error)
  }
})

export default router
