import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import ffmpegPath from 'ffmpeg-static'

const MAX_CONCURRENT = 2
let running = 0
const queue = []

export function acquire() {
  return new Promise((resolve) => {
    const grant = () => {
      let released = false
      resolve(() => {
        if (released) return
        released = true
        release()
      })
    }
    if (running < MAX_CONCURRENT) {
      running += 1
      grant()
      return
    }
    queue.push(grant)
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

function runFfmpeg(args, label = 'FFmpeg') {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args)
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve(stderr)
        return
      }
      reject(new Error(`${label} 失败，退出码 ${code}：${stderr.slice(-800)}`))
    })
  })
}

async function probeHeight(inputPath) {
  try {
    const stderr = await runFfmpeg(['-hide_banner', '-i', inputPath], '读取视频信息')
    const matches = [...stderr.matchAll(/(\d{2,4})x(\d{2,4})/g)]
    const heights = matches.map((match) => Number(match[2])).filter((value) => value >= 240 && value <= 4320)
    return heights.length ? Math.max(...heights) : 1080
  } catch (error) {
    const stderr = String(error?.message || '')
    const match = stderr.match(/(\d{2,4})x(\d{2,4})/)
    return match ? Number(match[2]) : 1080
  }
}

function variantConfig(sourceHeight) {
  const variants = [
    { key: 'origin', label: '原画质', height: sourceHeight, crf: 20, bandwidth: 6000, playlist: 'index.m3u8', segment: 'seg_%03d.ts', scale: null },
    { key: '720', label: '720P', height: Math.min(720, sourceHeight), crf: 22, bandwidth: 2800, playlist: '720.m3u8', segment: '720_%03d.ts', scale: 720 },
    { key: '480', label: '480P', height: Math.min(480, sourceHeight), crf: 23, bandwidth: 1400, playlist: '480.m3u8', segment: '480_%03d.ts', scale: 480 },
    { key: '360', label: '360P', height: Math.min(360, sourceHeight), crf: 24, bandwidth: 800, playlist: '360.m3u8', segment: '360_%03d.ts', scale: 360 }
  ]
  return variants.filter((variant, index) => index === 0 || variant.height >= 240)
}

function buildArgs(inputPath, outputDir, variant) {
  const args = [
    '-y', '-i', inputPath,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(variant.crf),
    '-maxrate', `${variant.bandwidth}k`, '-bufsize', `${variant.bandwidth * 2}k`,
    '-c:a', 'aac', '-ar', '44100',
    '-hls_time', '4', '-hls_playlist_type', 'vod',
    '-hls_segment_filename', path.join(outputDir, variant.segment)
  ]
  if (variant.scale) {
    args.push('-vf', `scale=-2:min(${variant.scale}\\,ih)`)
  }
  args.push(path.join(outputDir, variant.playlist))
  return args
}

async function encodeVariant(inputPath, outputDir, variant) {
  const releaseSlot = await acquire()
  try {
    await runFfmpeg(buildArgs(inputPath, outputDir, variant), `${variant.label} 切片`)
  } finally {
    releaseSlot()
  }
}

function masterPlaylist(variants) {
  const lines = ['#EXTM3U', '#EXT-X-VERSION:3']
  variants.forEach((variant) => {
    const width = variant.scale
      ? Math.round((variant.height * 16) / 9 / 2) * 2
      : Math.round((variant.height * 16) / 9 / 2) * 2
    lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${variant.bandwidth * 1000},RESOLUTION=${width}x${variant.height},NAME="${variant.label}"`)
    lines.push(variant.playlist)
  })
  return `${lines.join('\n')}\n`
}

async function sliceSingle(inputPath, outputDir) {
  const releaseSlot = await acquire()
  const variant = {
    key: 'origin', label: '原画质', crf: 23, bandwidth: 4000,
    playlist: 'index.m3u8', segment: 'seg_%03d.ts', scale: null
  }
  try {
    await runFfmpeg(buildArgs(inputPath, outputDir, variant), '单档切片')
    await writeFile(path.join(outputDir, 'master.m3u8'), masterPlaylist([{ ...variant, height: 1080 }]))
  } finally {
    releaseSlot()
  }
}

export async function sliceVideo(inputPath, outputDir) {
  await mkdir(outputDir, { recursive: true })
  try {
    const sourceHeight = await probeHeight(inputPath)
    const variants = variantConfig(sourceHeight)
    await Promise.all(variants.map((variant) => encodeVariant(inputPath, outputDir, variant)))
    await writeFile(path.join(outputDir, 'master.m3u8'), masterPlaylist(variants))
  } catch (error) {
    await rm(outputDir, { recursive: true, force: true })
    await mkdir(outputDir, { recursive: true })
    try {
      await sliceSingle(inputPath, outputDir)
    } catch (fallbackError) {
      await rm(outputDir, { recursive: true, force: true })
      throw fallbackError
    }
  }
}
