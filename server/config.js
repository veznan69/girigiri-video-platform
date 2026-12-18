import path from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
export const rootDir = path.resolve(currentDir, '..')

try {
  process.loadEnvFile(path.join(rootDir, '.env'))
} catch {
  // .env 为可选文件，缺省值即可启动开发环境
}

const env = process.env

export const config = {
  port: Number(env.PORT || 3000),
  db: {
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || 'root',
    database: env.DB_NAME || 'girigiri'
  },
  sessionSecret: env.SESSION_SECRET || 'girigiri-dev-secret-change-me',
  amapKey: env.AMAP_KEY || 'YOUR_AMAP_KEY',
  amapRestKey: env.AMAP_REST_KEY || '',
  publicDir: path.join(rootDir, 'server', 'public'),
  uploadDir: path.join(rootDir, 'server', 'uploads'),
  hlsDir: path.join(rootDir, 'server', 'public', 'hls')
}
