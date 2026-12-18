import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: '/api',
  timeout: 300000,
  withCredentials: true
})

http.interceptors.response.use(
  (response) => {
    if (response.config.responseType === 'blob') {
      return response.data
    }
    return response.data?.data
  },
  (error) => {
    console.error('[api error]', error)
    const message = error.response?.data?.message || error.message || '网络异常'
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

export const api = {
  auth: {
    me: () => http.get('/auth/me'),
    login: (data) => http.post('/auth/login', data),
    register: (data) => http.post('/auth/register', data),
    logout: () => http.post('/auth/logout')
  },
  users: {
    profile: (id) => http.get(`/users/${id}`),
    list: (params) => http.get('/users', { params }),
    update: (id, data) => http.put(`/users/${id}`, data),
    remove: (id) => http.delete(`/users/${id}`),
    followers: (id) => http.get(`/users/${id}/followers`),
    following: (id) => http.get(`/users/${id}/following`),
    follow: (id) => http.post(`/users/${id}/follow`),
    unfollow: (id) => http.delete(`/users/${id}/follow`),
    interactions: (id) => http.get(`/users/${id}/interactions`)
  },
  videos: {
    list: (params) => http.get('/videos', { params }),
    detail: (id) => http.get(`/videos/${id}`),
    categories: () => http.get('/videos/categories'),
    remove: (id) => http.delete(`/videos/${id}`)
  },
  comments: {
    list: (videoId, params = {}) => http.get('/comments', { params: { videoId, ...params } }),
    create: (data) => http.post('/comments', data),
    like: (id) => http.post(`/comments/${id}/like`)
  },
  danmaku: {
    list: (videoId, params = {}) => http.get('/danmaku', { params: { videoId, ...params } }),
    create: (data) => http.post('/danmaku', data),
    blocks: () => http.get('/danmaku/blocks'),
    addBlock: (word) => http.post('/danmaku/blocks', { word }),
    removeBlock: (word) => http.delete(`/danmaku/blocks/${encodeURIComponent(word)}`)
  },
  interactions: {
    listMine: () => http.get('/interactions/mine'),
    toggle: (data) => http.post('/interactions/toggle', data)
  },
  dynamics: {
    list: (params) => http.get('/dynamics', { params }),
    detail: (id) => http.get(`/dynamics/${id}`),
    create: (data) => http.post('/dynamics', data),
    update: (id, data) => http.put(`/dynamics/${id}`, data),
    remove: (id) => http.delete(`/dynamics/${id}`),
    toggleLike: (id) => http.post(`/dynamics/${id}/like`)
  },
  collections: {
    list: (params) => http.get('/collections', { params }),
    detail: (id) => http.get(`/collections/${id}`),
    favorites: (userId) => http.get(`/collections/favorites/${userId}`),
    create: (data) => http.post('/collections', data),
    update: (id, data) => http.put(`/collections/${id}`, data),
    remove: (id) => http.delete(`/collections/${id}`),
    addVideo: (id, videoId) => http.post(`/collections/${id}/videos`, { videoId }),
    removeVideo: (id, videoId) => http.delete(`/collections/${id}/videos/${videoId}`)
  },
  orders: {
    list: (params) => http.get('/orders', { params }),
    create: (data) => http.post('/orders', data),
    update: (id, data) => http.put(`/orders/${id}`, data),
    remove: (id) => http.delete(`/orders/${id}`),
    stats: () => http.get('/orders/stats')
  },
  charges: {
    summary: (toUserId) => http.get('/charges/summary', { params: { toUserId } }),
    create: (data) => http.post('/charges', data)
  },
  upload: {
    banner: (formData) => http.post('/upload/banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
    frames: (formData) => http.post('/upload/frames', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
    video: (formData, onProgress) => http.post('/upload/video', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total))
        }
      }
    })
  },
  export: {
    excel: () => http.get('/export/excel', { responseType: 'blob' }),
    pdf: () => http.get('/export/pdf', { responseType: 'blob' }),
    word: () => http.get('/export/word', { responseType: 'blob' })
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default http
