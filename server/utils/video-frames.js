import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import ffmpegPath from 'ffmpeg-static'
import { acquire } from './hls.js'

const DEFAULT_COUNT = 10

function parseDuration(stderr) {
  const match = String(stderr).match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  if (!match) return null
  const hours = Number(match[1]) || 0
  const minutes = Number(match[2]) || 0
  const seconds = Number(match[3]) || 0
  const duration = hours * 3600 + minutes * 60 + seconds
  return duration > 0 ? duration : null
}

function probe(inputPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, ['-hide_banner', '-i', inputPath])
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', reject)
    child.on('close', () => resolve(parseDuration(stderr)))
  })
}

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args)
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
        return
      }
      reject(new Error(`FFmpeg 抽帧失败，退出码 ${code}：${stderr.slice(-600)}`))
    })
  })
}

export async function extractFrames(inputPath, outputDir, token, count = DEFAULT_COUNT) {
  await mkdir(outputDir, { recursive: true })
  const releaseSlot = await acquire()
  try {
    const duration = await probe(inputPath)
    if (!duration) throw new Error('无法读取视频时长，可能不是可播放的视频文件')

    const actualCount = Math.min(count, Math.max(1, Math.floor(duration)))
    const frames = []
    for (let index = 0; index < actualCount; index += 1) {
      const time = (duration * (index + 1)) / (actualCount + 1)
      const name = `frame_${String(index + 1).padStart(2, '0')}.jpg`
      const outputPath = path.join(outputDir, name)
      await run([
        '-y', '-hide_banner', '-loglevel', 'error',
        '-ss', time.toFixed(2), '-i', inputPath,
        '-frames:v', '1', '-vf', 'scale=320:180', '-q:v', '4',
        outputPath
      ])
      frames.push({
        name,
        time: Number(time.toFixed(2)),
        url: `/uploads/frames/${token}/${name}`
      })
    }
    return frames
  } catch (error) {
    await rm(outputDir, { recursive: true, force: true })
    throw error
  } finally {
    releaseSlot()
  }
}
