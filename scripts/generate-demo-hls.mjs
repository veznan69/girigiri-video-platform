import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ffmpegPath from 'ffmpeg-static'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = path.join(root, 'server', 'public', 'hls', 'demo')
const videoPath = path.join(outputDir, 'test.mp4')

mkdirSync(outputDir, { recursive: true })

function run(args) {
  const result = spawnSync(ffmpegPath, args, { stdio: 'inherit' })
  if (result.status !== 0) {
    process.exitCode = 1
  }
}

if (!existsSync(videoPath)) {
  console.log('[demo:hls] 生成 10 秒测试视频...')
  run(['-y', '-f', 'lavfi', '-i', 'testsrc=duration=10:size=640x360:rate=30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', videoPath])
}

console.log('[demo:hls] 切片为 HLS...')
run([
  '-y', '-i', videoPath,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac',
  '-hls_time', '4', '-hls_playlist_type', 'vod',
  '-hls_segment_filename', path.join(outputDir, 'seg_%03d.ts'),
  path.join(outputDir, 'index.m3u8')
])

console.log(`[demo:hls] 完成：${outputDir}`)
