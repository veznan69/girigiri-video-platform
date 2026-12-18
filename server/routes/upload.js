import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { access, copyFile, mkdir, rm } from 'node:fs/promises'
import { Router } from 'express'
import multiparty from 'multiparty'
import { config } from '../config.js'
import { query } from '../db.js'
import { created, fail, ok } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'
import { sliceVideo } from '../utils/hls.js'
import { extractFrames } from '../utils/video-frames.js'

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

router.post('/frames', requireAuth, async (req, res, next) => {
  let tempVideoPath = null
  try {
    await mkdir(config.uploadDir, { recursive: true })
    const { files } = await parseForm(req)
    const videoFile = files.video?.[0]
    if (!videoFile) return fail(res, '请选择视频文件', 400)

    tempVideoPath = videoFile.path
    const token = `f${Date.now()}${randomBytes(4).toString('hex')}`
    const outputDir = path.join(config.uploadDir, 'frames', token)
    const frames = await extractFrames(tempVideoPath, outputDir, token)
    return ok(res, { token, frames }, '候选封面帧生成成功')
  } catch (error) {
    return next(error)
  } finally {
    if (tempVideoPath) await rm(tempVideoPath, { force: true }).catch(() => {})
  }
})

router.post('/banner', requireAuth, async (req, res, next) => {
  let tempPath = null
  try {
    await mkdir(config.uploadDir, { recursive: true })
    const { files } = await parseForm(req)
    const file = files.banner?.[0] || files.file?.[0]
    if (!file) return fail(res, '请选择横幅图片', 400)

    const ext = path.extname(file.originalFilename || '').toLowerCase()
    if (!['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext)) {
      return fail(res, '仅支持 jpg / png / gif / webp / svg 图片', 400)
    }

    tempPath = file.path
    const bannerDir = path.join(config.uploadDir, 'banner')
    await mkdir(bannerDir, { recursive: true })
    const fileName = `banner_${Date.now()}_${randomBytes(4).toString('hex')}${ext}`
    await copyFile(tempPath, path.join(bannerDir, fileName))
    return created(res, { url: `/uploads/banner/${fileName}` }, '横幅上传成功')
  } catch (error) {
    return next(error)
  } finally {
    if (tempPath) await rm(tempPath, { force: true }).catch(() => {})
  }
})

router.post('/video', requireAuth, async (req, res, next) => {
  let framesToken = null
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
    const coverUrlField = fields.coverUrl?.[0] || ''
    const frameMatch = coverUrlField
      ? coverUrlField.match(/^\/uploads\/frames\/([a-zA-Z0-9]+)\/frame_\d{2}\.jpg$/)
      : null

    if (coverUrlField && !frameMatch) {
      return fail(res, '封面来源无效', 400)
    }
    if (coverFile && !frameMatch) {
      framesToken = null
    } else if (frameMatch) {
      framesToken = frameMatch[1]
    }

    let coverUrl = coverFile ? `/uploads/${path.basename(coverFile.path)}` : ''
    if (!coverFile && frameMatch) {
      const selectedPath = path.join(config.uploadDir, 'frames', framesToken, path.basename(coverUrlField))
      try {
        await access(selectedPath)
      } catch {
        await rm(path.join(config.uploadDir, 'frames', framesToken), { recursive: true, force: true }).catch(() => {})
        framesToken = null
        return fail(res, '选中的封面帧不存在，请重新获取', 400)
      }
      const stableName = `cover_${Date.now()}${randomBytes(2).toString('hex')}.jpg`
      await copyFile(selectedPath, path.join(config.uploadDir, stableName))
      coverUrl = `/uploads/${stableName}`
    }

    const dirName = `v${Date.now()}${randomBytes(2).toString('hex')}`
    const hlsDir = path.join(config.hlsDir, dirName)

    const categoryRow = await query('SELECT id FROM categories WHERE id = ?', [categoryId])
    if (!categoryRow.length) {
      return fail(res, '所选分区不存在', 400)
    }

    await sliceVideo(videoFile.path, hlsDir)

    const m3u8Url = `/hls/${dirName}/master.m3u8`
    const sourceUrl = `/uploads/${path.basename(videoFile.path)}`

    const result = await query(
      `INSERT INTO videos
        (title, description, cover, source_url, m3u8_url, category_id, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, description, coverUrl, sourceUrl, m3u8Url, categoryId, req.currentUser.id]
    )

    if (framesToken) {
      await rm(path.join(config.uploadDir, 'frames', framesToken), { recursive: true, force: true }).catch(() => {})
    }
    return created(res, { id: result.insertId, m3u8Url, sourceUrl, coverUrl }, '上传成功，视频已切片')
  } catch (error) {
    if (framesToken) {
      await rm(path.join(config.uploadDir, 'frames', framesToken), { recursive: true, force: true }).catch(() => {})
    }
    return next(error)
  }
})

export default router
