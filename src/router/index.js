import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores'

const routes = [
  { path: '/', name: 'home', component: () => import('../views/HomeView.vue'), meta: { title: '首页' } },
  { path: '/video/:id', name: 'video-detail', component: () => import('../views/VideoDetailView.vue'), meta: { title: '视频播放' } },
  { path: '/user/:id', name: 'user-space', component: () => import('../views/UserSpaceView.vue'), meta: { title: '用户空间' } },
  { path: '/search', name: 'search', component: () => import('../views/SearchView.vue'), meta: { title: '搜索结果' } },
  { path: '/auth', name: 'auth', component: () => import('../views/AuthView.vue'), meta: { title: '登录 / 注册' } },
  { path: '/profile', name: 'profile', component: () => import('../views/ProfileView.vue'), meta: { title: '个人中心', requiresAuth: true } },
  { path: '/orders', name: 'orders', component: () => import('../views/OrdersView.vue'), meta: { title: '订单管理', requiresAuth: true } },
  { path: '/upload', name: 'creator-center', component: () => import('../views/CreatorCenterView.vue'), meta: { title: '创作中心', requiresAuth: true } },
  { path: '/upload/submit', name: 'upload', component: () => import('../views/UploadView.vue'), meta: { title: '视频投稿', requiresAuth: true } },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach(async (to) => {
  const store = useUserStore()
  if (!store.initialized) {
    await store.fetchMe()
  }
  if (to.meta.requiresAuth && !store.isLogin) {
    return { name: 'auth', query: { redirect: to.fullPath } }
  }
  document.title = `${to.meta.title || 'girigiri'} - girigiri 视频分享平台`
  return true
})

export default router
