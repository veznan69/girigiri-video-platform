import { defineStore } from 'pinia'
import { api } from '../api'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,
    initialized: false,
    loading: false
  }),
  getters: {
    isLogin: (state) => Boolean(state.user),
    isAdmin: (state) => state.user?.role === 'admin',
    displayName: (state) => state.user?.username || '未登录'
  },
  actions: {
    async fetchMe() {
      this.loading = true
      try {
        const data = await api.auth.me()
        this.user = data || null
      } catch (error) {
        this.user = null
      } finally {
        this.loading = false
        this.initialized = true
      }
    },
    async login(payload) {
      const data = await api.auth.login(payload)
      this.user = data
      return data
    },
    async register(payload) {
      const data = await api.auth.register(payload)
      this.user = data
      return data
    },
    async logout() {
      await api.auth.logout()
      this.user = null
    }
  }
})
