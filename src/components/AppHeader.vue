<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Search, Upload, User, Home, LayoutGrid, Crown, Bell,
  Sparkles, Star, Clock3, Lightbulb
} from 'lucide-vue-next'
import { useUserStore } from '../stores'
import PlaceholderAction from './PlaceholderAction.vue'

const router = useRouter()
const store = useUserStore()
const keyword = ref('')
const menuOpen = ref(false)
const scrolled = ref(false)
let hoverTimer = null

const userActions = [
  { label: '大会员', icon: Crown },
  { label: '消息', icon: Bell },
  { label: '动态', icon: Sparkles },
  { label: '收藏', icon: Star },
  { label: '历史', icon: Clock3 }
]

function onScroll() {
  scrolled.value = window.scrollY > 50
}
onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  if (hoverTimer) clearTimeout(hoverTimer)
})

function search() {
  router.push({ name: 'search', query: { q: keyword.value || undefined } })
}

function goUpload() {
  menuOpen.value = false
  router.push(store.isLogin ? '/upload/submit' : '/auth?redirect=/upload/submit')
}

function goSpace() {
  menuOpen.value = false
  if (store.user?.id) router.push(`/user/${store.user.id}`)
}

function openMenu() {
  if (hoverTimer) clearTimeout(hoverTimer)
  menuOpen.value = true
}

function closeMenuSoon() {
  if (hoverTimer) clearTimeout(hoverTimer)
  hoverTimer = setTimeout(() => { menuOpen.value = false }, 180)
}

function goAuth() {
  router.push('/auth')
}

async function logout() {
  await store.logout()
  menuOpen.value = false
  router.push('/')
}
</script>

<template>
  <header class="fixed top-0 left-0 w-full h-16 z-50 transition-colors duration-200"
    :class="scrolled ? 'bg-white border-b border-giri-border shadow-card' : 'bg-transparent'">
    <div class="giri-container h-full grid grid-cols-[1fr_auto_1fr] items-center gap-4">
      <nav class="flex items-center gap-1 text-sm" :class="scrolled ? 'text-giri-gray' : 'text-white/90'">
        <RouterLink to="/" class="flex items-center gap-1 px-2.5 py-2 rounded-lg"
          :class="scrolled ? 'hover:bg-giri-light hover:text-giri-pink' : 'hover:bg-white/15 hover:text-white'"><Home :size="15" />首页</RouterLink>
        <RouterLink to="/?category=知识科普" class="flex items-center gap-1 px-2.5 py-2 rounded-lg"
          :class="scrolled ? 'hover:bg-giri-light hover:text-giri-pink' : 'hover:bg-white/15 hover:text-white'"><LayoutGrid :size="15" />分区</RouterLink>
      </nav>

      <form class="w-[420px] max-w-[42vw]" @submit.prevent="search">
        <div class="relative">
          <input v-model="keyword" type="search" placeholder="搜索视频、UP主、分区..."
            class="w-full h-9 pl-10 pr-4 rounded-lg outline-none transition text-sm"
            :class="scrolled
              ? 'bg-giri-light border border-giri-border text-giri-dark placeholder:text-giri-subtle focus:bg-white focus:border-giri-pink'
              : 'bg-white/20 border border-white/30 text-white placeholder:text-white/70 focus:bg-white focus:text-giri-dark focus:placeholder:text-giri-subtle focus:border-giri-pink'" />
          <Search :size="16" class="absolute left-3 top-2.5" :class="scrolled ? 'text-giri-subtle' : 'text-white/80'" />
        </div>
      </form>

      <div class="justify-self-end flex items-center gap-3">
        <div class="relative shrink-0" @mouseenter="openMenu" @mouseleave="closeMenuSoon">
          <button v-if="store.isLogin" type="button"
            class="grid place-items-center rounded-full cursor-pointer transition-all duration-200 hover:scale-110"
            :class="[
              scrolled ? 'ring-2 ring-giri-border hover:ring-giri-pink' : 'ring-2 ring-white/70 hover:ring-white',
              menuOpen ? 'scale-110' : ''
            ]"
            :title="`进入 ${store.displayName} 的个人空间`"
            @click="goSpace">
            <img v-if="store.user?.avatar" :src="store.user.avatar" :alt="store.displayName"
              class="w-8 h-8 rounded-full object-cover bg-giri-light" />
            <span v-else class="w-8 h-8 rounded-full bg-giri-light text-giri-deep grid place-items-center font-bold">
              {{ store.displayName?.charAt(0).toUpperCase() }}
            </span>
          </button>
          <button v-else type="button" class="giri-btn-ghost !px-3 !py-2 !rounded-lg text-sm whitespace-nowrap"
            :class="scrolled ? '!text-giri-dark !border-giri-border !bg-white' : '!text-white !border-white/40 !bg-white/10'"
            @click="goAuth">登录</button>
          <div v-if="menuOpen && store.isLogin" class="absolute right-0 top-11 w-44 bg-white border border-giri-border rounded-lg shadow-card py-2 text-sm z-50 text-giri-dark">
            <button type="button" class="w-full text-left px-4 py-2 hover:bg-giri-light" @click="goSpace">个人空间</button>
            <RouterLink to="/profile" class="block px-4 py-2 hover:bg-giri-light" @click="menuOpen = false">个人中心</RouterLink>
            <RouterLink to="/orders" class="block px-4 py-2 hover:bg-giri-light" @click="menuOpen = false">我的订单</RouterLink>
            <button type="button" class="w-full text-left px-4 py-2 hover:bg-giri-light text-red-500" @click="logout">退出登录</button>
          </div>
        </div>
        <div class="hidden xl:flex items-center gap-3">
          <PlaceholderAction v-for="item in userActions" :key="item.label" :label="item.label" :icon="item.icon"
            :class="scrolled ? '!text-giri-gray' : '!text-white/80'" />
          <RouterLink to="/upload" class="flex flex-col items-center gap-1 text-xs leading-tight whitespace-nowrap transition hover:text-giri-pink"
            :class="scrolled ? 'text-giri-gray' : 'text-white/80'">
            <span class="w-9 h-9 rounded-full bg-gradient-to-br from-giri-pink to-orange-400 text-white grid place-items-center shadow-card"><Lightbulb :size="18" /></span>
            创作中心
          </RouterLink>
        </div>
        <button type="button" class="giri-btn-primary !px-4 !py-2 !rounded-lg text-sm shrink-0 whitespace-nowrap" @click="goUpload">
          <Upload :size="16" />投稿
        </button>
      </div>
    </div>
  </header>
</template>
