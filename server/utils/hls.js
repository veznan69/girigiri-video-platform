import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import ffmpegPath from 'ffmpeg-static'

const MAX_CONCURRENT = 2
let running = 0
const queue = []

function acquire() {
  return new Promise((resolve) => {
    if (running < MAX_CONCURRENT) {
      running += 1
      resolve()
      return
    }
    queue.push(resolve)
  })
}

function release() {
  if (queue.length) {
    const next = queue.shift()
    next()
    return
  }
  running -= 1
}

export async function sliceVideo(inputPath, outputDir) {
  await mkdir(outputDir, { recursive: true })
  const releaseSlot = await acquire()

  const args = [
    '-y', '-i', inputPath,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-c:a', 'aac', '-ar', '44100',
    '-hls_time', '4', '-hls_playlist_type', 'vod',
    '-hls_segment_filename', path.join(outputDir, 'seg_%03d.ts'),
    path.join(outputDir, 'index.m3u8')
  ]

  try {
    await new Promise((resolve, reject) => {
      const child = spawn(ffmpegPath, args)
      let stderr = ''
      child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
      child.on('error', reject)
      child.on('close', (code) => {
        if (code === 0) {
          resolve()
          return
        }
        reject(new Error(`FFmpeg 切片失败，退出码 ${code}：${stderr.slice(-800)}`))
      })
    })
  } catch (error) {
    await rm(outputDir, { recursive: true, force: true })
    throw error
  } finally {
    releaseSlot()
  }
}
