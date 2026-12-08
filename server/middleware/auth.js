import { fail } from '../utils/response.js'

export function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return fail(res, '请先登录', 401)
  }
  req.currentUser = req.session.user
  return next()
}

export function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user) {
    return fail(res, '请先登录', 401)
  }
  if (req.session.user.role !== 'admin') {
    return fail(res, '需要管理员权限', 403)
  }
  req.currentUser = req.session.user
  return next()
}

export function attachUser(req, _res, next) {
  req.currentUser = req.session?.user || null
  return next()
}
