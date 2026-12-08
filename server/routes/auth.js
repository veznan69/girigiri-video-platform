import { Router } from 'express'
import { query } from '../db.js'
import { ok, created, fail } from '../utils/response.js'
import { hashPassword, createSalt, toSafeUser } from '../utils/user.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  const { username, password, email = '' } = req.body || {}
  if (!username || !password) {
    return fail(res, '用户名和密码不能为空', 400)
  }
  if (String(username).length < 2 || String(password).length < 6) {
    return fail(res, '用户名至少 2 位，密码至少 6 位', 400)
  }
  try {
    const exists = await query('SELECT id FROM users WHERE username = ?', [username])
    if (exists.length) {
      return fail(res, '用户名已存在', 409)
    }
    const salt = createSalt()
    const result = await query(
      'INSERT INTO users (username, password, salt, email, role) VALUES (?, ?, ?, ?, ?)',
      [username, hashPassword(password, salt), salt, email, 'user']
    )
    const rows = await query('SELECT * FROM users WHERE id = ?', [result.insertId])
    const user = toSafeUser(rows[0])
    req.session.user = user
    return created(res, user, '注册成功')
  } catch (error) {
    return next(error)
  }
})

router.post('/login', async (req, res, next) => {
  const { username, password } = req.body || {}
  if (!username || !password) {
    return fail(res, '请输入用户名和密码', 400)
  }
  try {
    const rows = await query('SELECT * FROM users WHERE username = ?', [username])
    const row = rows[0]
    if (!row || row.password !== hashPassword(password, row.salt)) {
      return fail(res, '用户名或密码错误', 401)
    }
    const user = toSafeUser(row)
    req.session.user = user
    return ok(res, user, '登录成功')
  } catch (error) {
    return next(error)
  }
})

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid')
    return ok(res, null, '已退出登录')
  })
})

router.get('/me', (req, res) => {
  return ok(res, req.currentUser || null)
})

router.get('/check', (req, res) => {
  return ok(res, { logged: Boolean(req.session?.user) })
})

export default router
