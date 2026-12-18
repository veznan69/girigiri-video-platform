import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../src/api', () => ({
  api: {
    auth: {
      me: vi.fn(),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn()
    }
  }
}))

import { api } from '../../src/api'
import { useUserStore } from '../../src/stores/index.js'
import { DEFAULT_COVER, onCoverError, resolveCover } from '../../src/utils/cover.js'

const demoUser = { id: 1, username: 'demo', role: 'user' }

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('用户 store', () => {
  it('初始状态：未登录、非管理员、显示“未登录”', () => {
    const store = useUserStore()
    expect(store.isLogin).toBe(false)
    expect(store.isAdmin).toBe(false)
    expect(store.displayName).toBe('未登录')
    expect(store.initialized).toBe(false)
  })

  it('fetchMe 成功：写入用户并标记 initialized', async () => {
    api.auth.me.mockResolvedValue(demoUser)
    const store = useUserStore()
    await store.fetchMe()
    expect(store.user).toEqual(demoUser)
    expect(store.isLogin).toBe(true)
    expect(store.initialized).toBe(true)
    expect(store.loading).toBe(false)
  })

  it('fetchMe 失败：用户置空但仍标记 initialized', async () => {
    api.auth.me.mockRejectedValue(new Error('401'))
    const store = useUserStore()
    await store.fetchMe()
    expect(store.user).toBeNull()
    expect(store.initialized).toBe(true)
  })

  it('login 成功写入用户；logout 清空用户', async () => {
    api.auth.login.mockResolvedValue(demoUser)
    api.auth.logout.mockResolvedValue({})
    const store = useUserStore()
    await store.login({ username: 'demo', password: 'demo123' })
    expect(api.auth.login).toHaveBeenCalledWith({ username: 'demo', password: 'demo123' })
    expect(store.isLogin).toBe(true)
    await store.logout()
    expect(api.auth.logout).toHaveBeenCalled()
    expect(store.user).toBeNull()
    expect(store.isLogin).toBe(false)
  })

  it('register 成功写入用户', async () => {
    api.auth.register.mockResolvedValue({ id: 2, username: 'newbie', role: 'user' })
    const store = useUserStore()
    await store.register({ username: 'newbie', password: '123456' })
    expect(store.user.username).toBe('newbie')
  })

  it('管理员角色 isAdmin 为真', () => {
    const store = useUserStore()
    store.user = { id: 9, username: 'admin', role: 'admin' }
    expect(store.isAdmin).toBe(true)
    expect(store.displayName).toBe('admin')
  })
})

describe('封面工具', () => {
  it('resolveCover：空值回退到默认 SVG 封面', () => {
    expect(resolveCover('')).toBe(DEFAULT_COVER)
    expect(resolveCover('   ')).toBe(DEFAULT_COVER)
    expect(resolveCover(null)).toBe(DEFAULT_COVER)
  })

  it('resolveCover：非空值原样返回', () => {
    expect(resolveCover('/uploads/a.jpg')).toBe('/uploads/a.jpg')
  })

  it('DEFAULT_COVER 是 data URL 的 SVG', () => {
    expect(DEFAULT_COVER.startsWith('data:image/svg+xml')).toBe(true)
  })

  it('onCoverError：加载失败时替换为默认封面', () => {
    const target = { src: '/broken.jpg' }
    onCoverError({ target })
    expect(target.src).toBe(DEFAULT_COVER)
  })

  it('onCoverError：已是默认封面则不再赋值', () => {
    const target = { src: DEFAULT_COVER }
    onCoverError({ target })
    expect(target.src).toBe(DEFAULT_COVER)
  })

  it('onCoverError：事件对象缺失时不抛错', () => {
    expect(() => onCoverError(null)).not.toThrow()
    expect(() => onCoverError({})).not.toThrow()
  })
})
