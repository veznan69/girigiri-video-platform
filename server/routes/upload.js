import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { Router } from 'express'
import multiparty from 'multiparty'
import { config } from '../config.js'
import { query } from '../db.js'
import { created, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'
import { sliceVideo } from '../utils/hls.js'

const router = Router()

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = new multiparty.Form({ uploadDir: config.uploadDir })
    form.parse(req, (error, fields, files) => {
      if (error) {
        reject(error)
        return
      }
      resolve({ fields, files })
    })
  })
}

router.post('/video', requireAuth, async (req, res, next) => {
  try {
    await mkdir(config.uploadDir, { recursive: true })
    await mkdir(config.hlsDir, { recursive: true })
    const { fields, files } = await parseForm(req)
    const videoFile = files.video?.[0]
    const coverFile = files.cover?.[0]

    if (!videoFile) {
      return fail(res, '请选择视频文件', 400)
    }

    const title = fields.title?.[0] || path.basename(videoFile.originalFilename || '未命名视频')
    const description = fields.description?.[0] || ''
    const categoryId = Number(fields.categoryId?.[0]) || 1
    const location = fields.location?.[0] || ''
    const latitude = Number(fields.latitude?.[0]) || null
    const longitude = Number(fields.longitude?.[0]) || null
    const dirName = `v${Date.now()}${randomBytes(2).toString('hex')}`
    const hlsDir = path.join(config.hlsDir, dirName)

    await sliceVideo(videoFile.path, hlsDir)

    const m3u8Url = `/hls/${dirName}/index.m3u8`
    const sourceUrl = `/uploads/${path.basename(videoFile.path)}`
    const coverUrl = coverFile ? `/uploads/${path.basename(coverFile.path)}` : ''

    const result = await query(
      `INSERT INTO videos
        (title, description, cover, source_url, m3u8_url, category_id, user_id, location, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, description, coverUrl, sourceUrl, m3u8Url, categoryId, req.currentUser.id, location, latitude, longitude]
    )

    return created(res, { id: result.insertId, m3u8Url, sourceUrl, coverUrl }, '上传成功，视频已切片')
  } catch (error) {
    return next(error)
  }
})

export default router
