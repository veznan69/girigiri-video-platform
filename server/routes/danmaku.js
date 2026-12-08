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
    const rows = await query('SELECT * FROM danmaku WHERE video_id = ? ORDER BY time_point ASC LIMIT 1000', [videoId])
    return ok(res, rows)
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  const { videoId, content, timePoint = 0, color = '#FFFFFF', mode = 'scroll' } = req.body || {}
  if (!videoId || !content) {
    return fail(res, '弹幕内容不能为空', 400)
  }
  try {
    const result = await query(
      'INSERT INTO danmaku (video_id, user_id, content, time_point, color, mode) VALUES (?, ?, ?, ?, ?, ?)',
      [videoId, req.currentUser.id, String(content).slice(0, 100), Number(timePoint) || 0, color, mode]
    )
    await query('UPDATE videos SET danmaku_count = danmaku_count + 1 WHERE id = ?', [videoId])
    const rows = await query('SELECT * FROM danmaku WHERE id = ?', [result.insertId])
    return created(res, rows[0], '弹幕发送成功')
  } catch (error) {
    return next(error)
  }
})

export default router
