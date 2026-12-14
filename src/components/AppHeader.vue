<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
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

const userActions = [
  { label: '大会员', icon: Crown },
  { label: '消息', icon: Bell },
  { label: '动态', icon: Sparkles },
  { label: '收藏', icon: Star },
  { label: '历史', icon: Clock3 },
  { label: '创作中心', icon: Lightbulb }
]

function notify() {
  ElMessage.info('敬请期待')
}

function search() {
  router.push({ name: 'home', query: { q: keyword.value || undefined } })
}

function goUpload() {
  menuOpen.value = false
  router.push(store.isLogin ? '/upload' : '/auth?redirect=/upload')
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
  <header class="relative w-full h-16 z-50">
    <div class="giri-container h-full grid grid-cols-[1fr_auto_1fr] items-center gap-4">
      <nav class="flex items-center gap-1 text-sm text-white/90">
        <RouterLink to="/" class="flex items-center gap-1 px-2.5 py-2 rounded-lg hover:bg-white/15 hover:text-white"><Home :size="15" />首页</RouterLink>
        <RouterLink to="/?category=知识科普" class="flex items-center gap-1 px-2.5 py-2 rounded-lg hover:bg-white/15 hover:text-white"><LayoutGrid :size="15" />分区</RouterLink>
      </nav>

      <form class="w-[420px] max-w-[42vw]" @submit.prevent="search">
        <div class="relative">
          <input v-model="keyword" type="search" placeholder="搜索视频、UP主、分区..."
            class="w-full h-9 pl-10 pr-4 rounded-lg bg-white/20 border border-white/30 text-white placeholder:text-white/70 outline-none focus:bg-white focus:text-giri-dark focus:placeholder:text-giri-subtle focus:border-giri-pink transition text-sm" />
          <Search :size="16" class="absolute left-3 top-2.5 text-white/80" />
        </div>
      </form>

      <div class="justify-self-end flex items-center gap-3">
        <div class="relative shrink-0">
          <button v-if="store.isLogin" type="button" class="w-8 h-8 rounded-full bg-white/90 text-giri-deep grid place-items-center cursor-pointer hover:ring-2 hover:ring-white/70 transition" @click="menuOpen = !menuOpen">
            <User :size="17" />
          </button>
          <button v-else type="button" class="giri-btn-ghost !px-3 !py-2 !rounded-lg !text-white !border-white/40 !bg-white/10 text-sm whitespace-nowrap" @click="goAuth">登录</button>
          <div v-if="menuOpen" class="absolute right-0 top-10 w-40 bg-white border border-giri-border rounded-lg shadow-card py-2 text-sm z-50 text-giri-dark">
            <RouterLink to="/profile" class="block px-4 py-2 hover:bg-giri-light" @click="menuOpen = false">个人中心</RouterLink>
            <RouterLink to="/orders" class="block px-4 py-2 hover:bg-giri-light" @click="menuOpen = false">我的订单</RouterLink>
            <button type="button" class="w-full text-left px-4 py-2 hover:bg-giri-light text-red-500" @click="logout">退出登录</button>
          </div>
        </div>
        <div class="hidden xl:flex items-center gap-3">
          <PlaceholderAction v-for="item in userActions" :key="item.label" :label="item.label" :icon="item.icon" class="!text-white/80" />
        </div>
        <button type="button" class="giri-btn-primary !px-4 !py-2 !rounded-lg text-sm shrink-0 whitespace-nowrap" @click="goUpload">
          <Upload :size="16" />投稿
        </button>
      </div>
    </div>
  </header>
</template>
