export function ok(res, data = null, message = 'ok') {
  return res.status(200).json({ success: true, message, data })
}

export function created(res, data = null, message = 'created') {
  return res.status(201).json({ success: true, message, data })
}

export function fail(res, message = '请求失败', status = 400) {
  return res.status(status).json({ success: false, message, data: null })
}
