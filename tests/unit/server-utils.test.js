import { afterEach, describe, expect, it, vi } from 'vitest'
import { ok, created, fail } from '../../server/utils/response.js'
import { getClientIp, resolveIpRegion } from '../../server/utils/ip-region.js'

describe('统一响应格式', () => {
  function makeRes() {
    const res = { statusCode: null, body: null }
    res.status = vi.fn((code) => { res.statusCode = code; return res })
    res.json = vi.fn((body) => { res.body = body; return res })
    return res
  }

  it('ok 返回 200 与 success:true', () => {
    const res = makeRes()
    ok(res, { a: 1 }, '成功')
    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ success: true, message: '成功', data: { a: 1 } })
  })

  it('created 返回 201', () => {
    const res = makeRes()
    created(res, { id: 1 }, '创建成功')
    expect(res.statusCode).toBe(201)
    expect(res.body.success).toBe(true)
  })

  it('fail 默认 400，可指定状态码', () => {
    const res1 = makeRes()
    fail(res1, '参数错误')
    expect(res1.statusCode).toBe(400)
    expect(res1.body).toEqual({ success: false, message: '参数错误', data: null })

    const res2 = makeRes()
    fail(res2, '未登录', 401)
    expect(res2.statusCode).toBe(401)
  })
})

describe('getClientIp 提取', () => {
  it('优先取 X-Forwarded-For 的第一个 IP', () => {
    const req = { headers: { 'x-forwarded-for': '203.0.113.5, 70.41.3.80' }, ip: '127.0.0.1' }
    expect(getClientIp(req)).toBe('203.0.113.5')
  })

  it('IPv6 带作用域索引时去掉 % 后缀', () => {
    const req = { headers: { 'x-forwarded-for': 'fe80::1%eth0' }, ip: '127.0.0.1' }
    expect(getClientIp(req)).toBe('fe80::1')
  })

  it('无 X-Forwarded-For 时回退到 req.ip', () => {
    const req = { headers: {}, ip: '::ffff:192.168.1.9' }
    expect(getClientIp(req)).toBe('::ffff:192.168.1.9')
  })

  it('全部缺失时返回空串', () => {
    const req = { headers: {} }
    expect(getClientIp(req)).toBe('')
  })
})

describe('resolveIpRegion 归属地解析', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('本机与内网 IP 返回“局域网”，不发起网络请求', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    expect(await resolveIpRegion('127.0.0.1')).toBe('局域网')
    expect(await resolveIpRegion('::1')).toBe('局域网')
    expect(await resolveIpRegion('10.1.2.3')).toBe('局域网')
    expect(await resolveIpRegion('172.16.0.9')).toBe('局域网')
    expect(await resolveIpRegion('192.168.10.20')).toBe('局域网')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('公网 IP 调用高亮接口并拼接省市', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ status: '1', province: '广东省', city: '深圳市' })
    })))
    expect(await resolveIpRegion('114.114.114.114')).toBe('广东省深圳')
  })

  it('城市与省份相同时只返回省份', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ status: '1', province: '北京市', city: '北京市' })
    })))
    expect(await resolveIpRegion('123.112.1.4')).toBe('北京市')
  })

  it('接口返回失败状态时返回“未知属地”', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ status: '0' }) })))
    expect(await resolveIpRegion('8.8.8.8')).toBe('未知属地')
  })

  it('HTTP 非 2xx 时返回“未知属地”', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })))
    expect(await resolveIpRegion('8.8.8.8')).toBe('未知属地')
  })

  it('网络异常时兜底返回“未知属地”', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network down') }))
    expect(await resolveIpRegion('8.8.8.8')).toBe('未知属地')
  })
})
