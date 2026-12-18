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
    const date = String(req.query.date || '').trim()
    const sort = String(req.query.sort || '').trim()
    const conditions = ['video_id = ?']
    const params = [videoId]
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      conditions.push('DATE(created_at) = ?')
      params.push(date)
    }
    const order = sort === 'created' ? 'created_at DESC, id DESC' : 'time_point ASC'
    const rows = await query(
      `SELECT * FROM danmaku WHERE ${conditions.join(' AND ')} ORDER BY ${order} LIMIT 1000`,
      params
    )
    return ok(res, rows)
  } catch (error) {
    return next(error)
  }
})

// ============ 弹幕屏蔽词（按用户持久化） ============

const BLOCK_WORD_MAX = 20 // 与前端输入框 maxlength 保持一致

async function listBlockWords(userId) {
  const rows = await query('SELECT word FROM danmaku_blocks WHERE user_id = ? ORDER BY created_at ASC, id ASC', [userId])
  return rows.map((row) => row.word)
}

router.get('/blocks', requireAuth, async (req, res, next) => {
  try {
    return ok(res, { list: await listBlockWords(req.currentUser.id) })
  } catch (error) {
    return next(error)
  }
})

router.post('/blocks', requireAuth, async (req, res, next) => {
  const word = String(req.body?.word || '').trim().slice(0, BLOCK_WORD_MAX)
  if (!word) {
    return fail(res, '屏蔽词不能为空', 400)
  }
  try {
    await query('INSERT IGNORE INTO danmaku_blocks (user_id, word) VALUES (?, ?)', [req.currentUser.id, word])
    return created(res, { list: await listBlockWords(req.currentUser.id) }, '屏蔽词已添加')
  } catch (error) {
    return next(error)
  }
})

router.delete('/blocks/:word', requireAuth, async (req, res, next) => {
  const word = String(req.params.word || '').trim()
  if (!word) {
    return fail(res, '屏蔽词不能为空', 400)
  }
  try {
    await query('DELETE FROM danmaku_blocks WHERE user_id = ? AND word = ?', [req.currentUser.id, word])
    return ok(res, { list: await listBlockWords(req.currentUser.id) }, '屏蔽词已移除')
  } catch (error) {
    return next(error)
  }
})

// ============ 弹幕发送 ============

router.post('/', requireAuth, async (req, res, next) => {
  const { videoId, content, timePoint = 0, color = '#FFFFFF', mode = 'scroll' } = req.body || {}
  if (!videoId || !content) {
    return fail(res, '弹幕内容不能为空', 400)
  }
  try {
    const videoExists = await query('SELECT id FROM videos WHERE id = ?', [videoId])
    if (!videoExists.length) {
      return fail(res, '视频不存在', 404)
    }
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
