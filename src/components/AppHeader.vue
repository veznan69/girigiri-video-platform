<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Upload, User, Home, LayoutGrid, Trophy } from 'lucide-vue-next'
import { useUserStore } from '../stores'

const router = useRouter()
const store = useUserStore()
const keyword = ref('')

function search() {
  router.push({ name: 'home', query: { q: keyword.value || undefined } })
}

function goUpload() {
  router.push(store.isLogin ? '/upload' : '/auth?redirect=/upload')
}

function goAuth() {
  router.push('/auth')
}

async function logout() {
  await store.logout()
  router.push('/')
}
</script>

<template>
  <header class="fixed top-0 left-0 right-0 h-[66px] z-50 glass border-b border-giri-border">
    <div class="h-full max-w-[1280px] mx-auto px-5 flex items-center gap-6">
      <RouterLink to="/" class="flex items-center gap-2 shrink-0 group">
        <span class="w-9 h-9 rounded-xl bg-gradient-to-br from-giri-pink to-giri-blue text-white grid place-items-center font-black text-lg shadow-float group-hover:scale-105 transition">G</span>
        <span class="font-extrabold text-lg tracking-wide hidden sm:block">girigiri</span>
      </RouterLink>

      <nav class="hidden md:flex items-center gap-1 text-sm font-medium text-giri-gray">
        <RouterLink to="/" class="flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-pink-50 hover:text-giri-pink"><Home :size="16" />首页</RouterLink>
        <RouterLink to="/?category=知识科普" class="flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-pink-50 hover:text-giri-pink"><LayoutGrid :size="16" />分区</RouterLink>
        <RouterLink to="/?sort=views" class="flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-pink-50 hover:text-giri-pink"><Trophy :size="16" />热门</RouterLink>
      </nav>

      <form class="flex-1 max-w-[420px] ml-auto" @submit.prevent="search">
        <div class="relative">
          <input v-model="keyword" type="search" placeholder="搜索视频、UP主、分区..."
            class="w-full h-10 pl-10 pr-4 rounded-full bg-giri-light border border-transparent outline-none focus:border-giri-pink focus:bg-white transition" />
          <Search :size="17" class="absolute left-3 top-3 text-giri-gray" />
        </div>
      </form>

      <button type="button" class="giri-btn-primary !px-4 !py-2 text-sm shrink-0" @click="goUpload">
        <Upload :size="16" />投稿
      </button>

      <div class="relative shrink-0">
        <button v-if="store.isLogin" type="button" class="w-9 h-9 rounded-full bg-pink-100 text-giri-deep grid place-items-center cursor-pointer" @click="$refs.menu?.classList.toggle('hidden')">
          <User :size="18" />
        </button>
        <button v-else type="button" class="giri-btn-ghost !px-3 !py-2 text-sm" @click="goAuth">登录</button>
        <div ref="menu" class="hidden absolute right-0 top-11 w-40 bg-white border border-giri-border rounded-xl shadow-card py-2 text-sm z-50">
          <RouterLink to="/profile" class="block px-4 py-2 hover:bg-giri-light">个人中心</RouterLink>
          <RouterLink to="/orders" class="block px-4 py-2 hover:bg-giri-light">我的订单</RouterLink>
          <button type="button" class="w-full text-left px-4 py-2 hover:bg-giri-light text-red-500" @click="logout">退出登录</button>
        </div>
      </div>
    </div>
  </header>
</template>
