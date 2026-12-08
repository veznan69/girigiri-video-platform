import { describe, expect, it } from 'vitest'
import XLSX from 'xlsx'
import { hashPassword, createSalt, toSafeUser } from '../../server/utils/user.js'
import { buildExcel } from '../../server/utils/export.js'

describe('用户工具函数', () => {
  it('使用盐值对密码做 MD5 加密', () => {
    expect(hashPassword('demo123', 'girigiri')).toHaveLength(32)
    expect(hashPassword('demo123', 'girigiri')).not.toBe(hashPassword('demo123', 'other'))
  })

  it('生成 8 位十六进制盐值', () => {
    expect(createSalt()).toMatch(/^[0-9a-f]{8}$/)
  })

  it('过滤数据库敏感字段', () => {
    const safe = toSafeUser({ id: 1, username: 'demo', password: 'xxx', salt: 'yyy', role: 'user' })
    expect(safe).not.toHaveProperty('password')
    expect(safe).not.toHaveProperty('salt')
    expect(safe.username).toBe('demo')
  })
})

describe('Excel 导出工具', () => {
  it('生成可解析的 xlsx 工作簿', () => {
    const buffer = buildExcel([{ order_no: 'ORD-1', type: 'paid', amount: 12, status: 'paid', remark: '测试', created_at: '2026-12-08 10:00:00' }])
    const book = XLSX.read(buffer, { type: 'buffer' })
    const rows = XLSX.utils.sheet_to_json(book.Sheets['订单明细'])
    expect(rows[0]['订单号']).toBe('ORD-1')
    expect(rows[0]['金额']).toBe(12)
  })
})
