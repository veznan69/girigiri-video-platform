<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import moment from 'moment'
import { User, Video, MessageCircle } from 'lucide-vue-next'
import { api } from '../api'

const route = useRoute()
const profile = ref(null)
const activeTab = ref('videos')
const loading = ref(true)

const formatTime = (value) => (value ? moment(value).format('YYYY-MM-DD HH:mm') : '')

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}

onMounted(async () => {
  loading.value = true
  try {
    profile.value = await api.users.profile(route.params.id)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="giri-container py-8">
    <div v-if="loading" class="giri-card text-center py-20 text-giri-subtle">用户空间加载中...</div>
    <template v-else-if="profile">
      <div class="giri-card p-6 flex flex-wrap items-center gap-5 mb-6">
        <div class="w-16 h-16 rounded-full bg-gradient-to-br from-giri-pink to-giri-blue text-white grid place-items-center text-2xl font-black shrink-0">
          {{ profile.user.username?.charAt(0).toUpperCase() }}
        </div>
        <div class="flex-1 min-w-0">
          <h1 class="text-2xl font-black flex items-center gap-3">
            <User :size="22" class="text-giri-pink" />{{ profile.user.username }}
            <span v-if="profile.user.role === 'admin'" class="giri-tag">管理员</span>
          </h1>
          <p class="text-giri-subtle mt-1">注册于 {{ formatTime(profile.user.created_at) }} · {{ profile.videos.length }} 个视频 · {{ profile.comments.length }} 条评论</p>
        </div>
      </div>

      <div class="giri-card p-6">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="TA的视频" name="videos">
            <div v-if="!profile.videos.length" class="text-center py-16 text-giri-subtle">该用户还没有发布视频</div>
            <div v-else class="space-y-3">
              <RouterLink v-for="item in profile.videos" :key="item.id" :to="`/video/${item.id}`" class="flex gap-4 p-3 rounded-lg hover:bg-giri-light transition group">
                <img :src="item.cover" :alt="item.title" class="w-32 h-20 object-cover rounded-md bg-giri-dark shrink-0" />
                <div class="min-w-0 flex-1">
                  <p class="font-semibold group-hover:text-giri-pink line-clamp-2">{{ item.title }}</p>
                  <p class="text-xs text-giri-subtle mt-2">{{ formatCount(item.views) }} 次播放 · {{ formatTime(item.created_at) }}</p>
                </div>
              </RouterLink>
            </div>
          </el-tab-pane>

          <el-tab-pane label="TA的评论" name="comments">
            <div v-if="!profile.comments.length" class="text-center py-16 text-giri-subtle">该用户还没有发表评论</div>
            <div v-else class="space-y-3">
              <div v-for="item in profile.comments" :key="item.id" class="p-3 rounded-lg bg-giri-light">
                <p class="text-giri-dark">{{ item.content }}</p>
                <RouterLink :to="`/video/${item.video_id}`" class="text-xs text-giri-pink mt-2 inline-flex items-center gap-1 hover:underline">
                  <MessageCircle :size="12" />{{ item.video_title || '查看视频' }}
                </RouterLink>
                <span class="text-xs text-giri-subtle ml-3">{{ formatTime(item.created_at) }}</span>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </template>
    <div v-else class="giri-card text-center py-20 text-giri-subtle">
      <Video :size="32" class="mx-auto mb-3 text-giri-pink" />用户不存在
    </div>
  </section>
</template>
