import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { buildExcel, buildPdf, buildWord } from '../utils/export.js'

const router = Router()

function filename(name, ext) {
  return encodeURIComponent(`${name}-${new Date().toISOString().slice(0, 10)}.${ext}`)
}

async function exportRows(req) {
  if (req.currentUser.role === 'admin') {
    return query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 500')
  }
  return query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 500', [req.currentUser.id])
}

router.get('/excel', requireAuth, async (req, res, next) => {
  try {
    const buffer = buildExcel(await exportRows(req))
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${filename('girigiri-orders', 'xlsx')}`)
    return res.send(buffer)
  } catch (error) {
    return next(error)
  }
})

router.get('/pdf', requireAuth, async (req, res, next) => {
  try {
    const buffer = buildPdf(await exportRows(req))
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${filename('girigiri-orders', 'pdf')}`)
    return res.send(buffer)
  } catch (error) {
    return next(error)
  }
})

router.get('/word', requireAuth, async (req, res, next) => {
  try {
    const buffer = await buildWord(await exportRows(req))
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${filename('girigiri-orders', 'docx')}`)
    return res.send(buffer)
  } catch (error) {
    return next(error)
  }
})

export default router
