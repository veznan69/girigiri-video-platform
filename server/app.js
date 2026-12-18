import path from 'node:path'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import session from 'express-session'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import bodyParser from 'body-parser'
import favicon from 'serve-favicon'
import { config } from './config.js'
import { ok } from './utils/response.js'
import { attachUser } from './middleware/auth.js'
import { notFound, errorHandler } from './middleware/error.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import videoRoutes from './routes/videos.js'
import commentRoutes from './routes/comments.js'
import danmakuRoutes from './routes/danmaku.js'
import interactionRoutes from './routes/interactions.js'
import dynamicRoutes from './routes/dynamics.js'
import collectionRoutes from './routes/collections.js'
import orderRoutes from './routes/orders.js'
import chargeRoutes from './routes/charges.js'
import uploadRoutes from './routes/upload.js'
import exportRoutes from './routes/export.js'

const app = express()
const currentDir = path.dirname(fileURLToPath(import.meta.url))

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(morgan('dev', { skip: req => req.path.startsWith('/hls') || req.path.startsWith('/uploads') }))
app.use(bodyParser.json({ limit: '10mb' }))
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())
app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 * 7 }
}))
app.use(attachUser)

const faviconPath = path.join(config.publicDir, 'favicon.ico')
if (existsSync(faviconPath)) {
  app.use(favicon(faviconPath))
}

app.use(express.static(config.publicDir, {
  setHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
}))

app.use('/hls', express.static(config.hlsDir, {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.m3u8')) res.setHeader('Content-Type', 'application/vnd.apple.mpegurl')
    if (filePath.endsWith('.ts')) res.setHeader('Content-Type', 'video/mp2t')
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
}))
app.use('/uploads', express.static(config.uploadDir))

app.get('/api/health', (_req, res) => ok(res, { status: 'ok', service: 'girigiri-api' }))
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/videos', videoRoutes)
app.use('/api/comments', commentRoutes)
app.use('/api/danmaku', danmakuRoutes)
app.use('/api/interactions', interactionRoutes)
app.use('/api/dynamics', dynamicRoutes)
app.use('/api/collections', collectionRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/charges', chargeRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/export', exportRoutes)

app.use(notFound)
app.use(errorHandler)

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  app.listen(config.port, () => {
    console.log(`[girigiri] API 已启动: http://localhost:${config.port}`)
    console.log(`[girigiri] 静态目录: ${currentDir}`)
  })
}

export default app
