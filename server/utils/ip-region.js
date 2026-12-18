import { config } from '../config.js'

const UNKNOWN = '未知属地'
const LOCAL = '局域网'

function cleanIp(value) {
  const text = String(value || '').trim()
  return text.includes('%') ? text.split('%')[0] : text
}

export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for']
  if (forwarded) {
    const first = String(forwarded).split(',')[0].trim()
    if (first) return cleanIp(first)
  }
  return cleanIp(req.ip || req.socket?.remoteAddress || '')
}

function isLocalIp(ip) {
  if (!ip) return true
  if (ip === '::1' || ip === 'localhost') return true
  const normalized = ip.startsWith('::ffff:') ? ip.slice(7) : ip
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(normalized)) return false
  const [a, b] = normalized.split('.').map(Number)
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || a === 0
}

function formatRegion(province, city) {
  if (!province) return UNKNOWN
  if (!city || city === province) return province
  return `${province}${city.replace(/市$/, '')}`
}

export async function resolveIpRegion(reqOrIp) {
  const ip = typeof reqOrIp === 'string' ? cleanIp(reqOrIp) : getClientIp(reqOrIp)
  if (isLocalIp(ip)) return LOCAL

  const key = config.amapRestKey
  if (!key || key.startsWith('YOUR_')) return UNKNOWN

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 1800)
  try {
    const url = `https://restapi.amap.com/v3/ip?key=${encodeURIComponent(key)}&ip=${encodeURIComponent(ip)}&output=json`
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) return UNKNOWN
    const data = await response.json()
    if (String(data.status) !== '1') return UNKNOWN
    return formatRegion(data.province || '', data.city || '')
  } catch {
    return UNKNOWN
  } finally {
    clearTimeout(timer)
  }
}

export default resolveIpRegion
