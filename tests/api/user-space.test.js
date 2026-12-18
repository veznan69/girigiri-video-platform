import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../../server/app.js'
import { query } from '../../server/db.js'
import { hashPassword } from '../../server/utils/user.js'

vi.mock('../../server/db.js', () => {
  const query = vi.fn()
  return { query, default: { query } }
})

const user = {
  id: 1,
  username: 'demo',
  password: hashPassword('demo123', 'girigiri'),
  salt: 'girigiri',
  email: 'demo@girigiri.dev',
  role: 'user',
  avatar: '',
  bio: '测试签名',
  banner: 'linear-gradient(135deg, #FB7299, #00AEEC)',
  created_at: '2026-12-08 10:00:00'
}

const video = {
  id: 1,
  title: '测试视频',
  cover: '/cover.jpg',
  views: 120,
  danmaku_count: 3,
  category_name: '知识科普',
  created_at: '2026-12-16 10:00:00'
}

const dynamic = {
  id: 9,
  user_id: 1,
  username: 'demo',
  avatar: '',
  content: '今天发布了一条新视频',
  images: '[]',
  video_id: 1,
  video_title: '测试视频',
  video_cover: '/cover.jpg',
  like_count: 2,
  liked: 0,
  created_at: '2026-12-18 09:00:00'
}

const collection = {
  id: 4,
  user_id: 1,
  username: 'demo',
  avatar: '',
  title: '我的合集',
  description: '测试合集',
  cover: '',
  type: 'collection',
  item_count: 1,
  created_at: '2026-12-18 09:00:00'
}

function mockDatabase() {
  query.mockImplementation(async (sql) => {
    const text = String(sql)
    if (text.includes('SELECT * FROM users WHERE username')) return [user]
    if (text.includes('SELECT * FROM users WHERE id = ?')) return [user]
    if (text.includes('SELECT id, username, avatar, role, bio, banner, created_at FROM users WHERE id = ?')) return [user]
    if (text.includes('FROM videos v LEFT JOIN categories')) return [video]
    if (text.includes('FROM comments c LEFT JOIN videos')) return []
    if (text.includes('(SELECT COUNT(*) FROM videos WHERE user_id = ?) AS videos')) {
      return [{ videos: 3, comments: 0, views: 120, followers: 2, following: 1, likes: 1 }]
    }
    if (text.includes('AS favorited_at')) return [{ ...video, favorited_at: '2026-12-18 10:00:00' }]
    if (text.includes('FROM interactions i') && text.includes('JOIN users u ON i.user_id')) {
      return [{ type: 'like', username: 'linxiaoyu', user_id: 3, video_id: 1, video_title: '测试视频' }]
    }
    if (text.includes('FROM follows f JOIN users u ON f.follower_id')) return [{ id: 3, username: 'linxiaoyu', bio: '' }]
    if (text.includes('FROM follows f JOIN users u ON f.following_id')) return [{ id: 2, username: 'admin', bio: '' }]
    if (text.includes('SELECT created_at FROM follows WHERE follower_id')) return []
    if (text.includes('SELECT id FROM users WHERE id = ?')) return [user]
    if (text.includes('INSERT INTO follows') || text.includes('DELETE FROM follows')) return []
    if (text.includes('UPDATE users SET')) return []

    if (text.includes('SELECT COUNT(*) AS count FROM dynamics')) return [{ count: 1 }]
    if (text.includes('FROM dynamics d')) return [dynamic]
    if (text.includes('SELECT user_id FROM dynamics WHERE id = ?')) return [{ user_id: 1 }]
    if (text.includes('SELECT id FROM dynamics WHERE id = ?')) return [{ id: 9 }]
    if (text.includes('INSERT INTO dynamics')) return { insertId: 9 }
    if (text.includes('UPDATE dynamics') || text.includes('DELETE FROM dynamics') || text.includes('DELETE FROM dynamic_likes')) return []
    if (text.includes('FROM dynamic_likes WHERE dynamic_id')) return []
    if (text.includes('INSERT INTO dynamic_likes')) return []

    if (text.includes('FROM collections c JOIN users u ON c.user_id = u.id WHERE c.id = ?')) return [collection]
    if (text.includes('FROM collections c JOIN users u')) return [collection]
    if (text.includes('FROM collection_items ci')) return [{ ...video, sort: 1, uploader: 'demo' }]
    if (text.includes('SELECT user_id FROM collections WHERE id = ?')) return [{ user_id: 1 }]
    if (text.includes('INSERT INTO collections')) return { insertId: 4 }
    if (text.includes('UPDATE collections') || text.includes('DELETE FROM collections') || text.includes('DELETE FROM collection_items')) return []
    if (text.includes('INSERT INTO collection_items')) return []
    if (text.includes('SELECT COALESCE(MAX(sort)')) return [{ max_sort: 1 }]
    if (text.includes('FROM collection_items WHERE collection_id')) return []
    if (text.includes('SELECT id FROM videos WHERE id = ?')) return [{ id: 1 }]
    if (text.includes('SELECT id FROM videos WHERE id IN')) return [{ id: 1 }]
    return []
  })
}

beforeEach(() => {
  query.mockReset()
  mockDatabase()
})

async function loginAgent() {
  const agent = request.agent(app)
  await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo123' })
  return agent
}

describe('用户空间接口', () => {
  it('主页返回资料、统计、投稿和最近互动', async () => {
    const res = await request(app).get('/api/users/1')
    expect(res.status).toBe(200)
    expect(res.body.data.user.bio).toBe('测试签名')
    expect(res.body.data.stats.followers).toBe(2)
    expect(res.body.data.videos[0].title).toBe('测试视频')
    expect(res.body.data.recentInteractions[0].type).toBe('like')
  })

  it('空间主人可以更新简介和横幅', async () => {
    const agent = await loginAgent()
    const res = await agent.put('/api/users/1').send({ bio: '新的签名', banner: 'linear-gradient(#fff, #000)' })
    expect(res.status).toBe(200)
    expect(res.body.data.bio).toBe('测试签名')
    expect(query.mock.calls.some(([sql]) => String(sql).includes('UPDATE users SET bio = ?, banner = ?'))).toBe(true)
  })

  it('访客可以关注其他用户', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/users/2/follow')
    expect(res.status).toBe(200)
    expect(res.body.data.active).toBe(true)
  })

  it('粉丝和关注列表返回真实用户', async () => {
    const followers = await request(app).get('/api/users/1/followers')
    const following = await request(app).get('/api/users/1/following')
    expect(followers.body.data.list[0].username).toBe('linxiaoyu')
    expect(following.body.data.list[0].username).toBe('admin')
  })
})

describe('动态接口', () => {
  it('登录用户可以发布动态', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/dynamics').send({ content: '今天发布了一条新视频', videoId: 1 })
    expect(res.status).toBe(201)
    expect(res.body.data.id).toBe(9)
    expect(res.body.data.images).toEqual([])
  })

  it('点赞接口返回最新点赞状态', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/dynamics/9/like')
    expect(res.status).toBe(200)
    expect(typeof res.body.data.liked).toBe('boolean')
    expect(res.body.data.like_count).toBe(2)
  })

  it('动态列表按用户返回数据', async () => {
    const res = await request(app).get('/api/dynamics?userId=1')
    expect(res.status).toBe(200)
    expect(res.body.data.total).toBe(1)
    expect(res.body.data.list[0].content).toBe('今天发布了一条新视频')
  })
})

describe('合集与收藏接口', () => {
  it('合集列表返回视频数量', async () => {
    const res = await request(app).get('/api/collections?userId=1')
    expect(res.status).toBe(200)
    expect(res.body.data.list[0].item_count).toBe(1)
  })

  it('收藏列表来自真实互动记录', async () => {
    const res = await request(app).get('/api/collections/favorites/1')
    expect(res.status).toBe(200)
    expect(res.body.data.list[0].favorited_at).toBe('2026-12-18 10:00:00')
  })

  it('登录用户可以创建合集并关联视频', async () => {
    const agent = await loginAgent()
    const res = await agent.post('/api/collections').send({
      title: '我的合集', description: '测试合集', type: 'collection', videoIds: [1]
    })
    expect(res.status).toBe(201)
    expect(res.body.data.videos[0].title).toBe('测试视频')
    expect(query.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO collection_items'))).toBe(true)
  })

  it('登录用户可以编辑和删除自己的合集', async () => {
    const agent = await loginAgent()
    const updated = await agent.put('/api/collections/4').send({ title: '更新后的合集', videoIds: [1] })
    const removed = await agent.delete('/api/collections/4')
    expect(updated.status).toBe(200)
    expect(removed.status).toBe(200)
  })
})
