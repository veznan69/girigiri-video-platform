<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import Hls from 'hls.js'
import moment from 'moment'
import { Heart, Coins, Star, Share2, MessageCircle, ThumbsUp } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'
import VideoCard from '../components/VideoCard.vue'
import DanmakuLayer from '../components/DanmakuLayer.vue'
import AmapPanel from '../components/AmapPanel.vue'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const video = ref(null)
const related = ref([])
const comments = ref([])
const danmakuList = ref([])
const currentTime = ref(0)
const commentText = ref('')
const loading = ref(true)
const videoEl = ref(null)
let hls = null

const formatTime = (value) => moment(value).fromNow()
const requireLogin = () => {
  if (!store.isLogin) {
    router.push(`/auth?redirect=${encodeURIComponent(route.fullPath)}`)
    return false
  }
  return true
}

async function loadComments() {
  const data = await api.comments.list(route.params.id)
  comments.value = Array.isArray(data) ? data : []
}

async function loadDanmaku() {
  const data = await api.danmaku.list(route.params.id)
  danmakuList.value = Array.isArray(data) ? data : []
}

function initPlayer() {
  const source = video.value.m3u8_url || video.value.source_url
  if (!source || !videoEl.value) return
  if (videoEl.value.canPlayType('application/vnd.apple.mpegurl')) {
    videoEl.value.src = source
    return
  }
  if (Hls.isSupported()) {
    hls = new Hls()
    hls.loadSource(source)
    hls.attachMedia(videoEl.value)
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) console.error('[hls fatal]', data)
    })
    return
  }
  videoEl.value.src = source
}

async function loadAll() {
  loading.value = true
  try {
    const data = await api.videos.detail(route.params.id)
    video.value = data.video
    related.value = data.related || []
    await nextTick()
    initPlayer()
    await Promise.all([loadComments(), loadDanmaku()])
  } finally {
    loading.value = false
  }
}

async function sendDanmaku(payload) {
  if (!requireLogin()) return
  await api.danmaku.create({ videoId: Number(route.params.id), timePoint: currentTime.value, ...payload })
  ElMessage.success('弹幕发送成功')
  await loadDanmaku()
}

async function postComment() {
  if (!requireLogin()) return
  if (!commentText.value.trim()) return
  await api.comments.create({ videoId: Number(route.params.id), content: commentText.value.trim() })
  commentText.value = ''
  ElMessage.success('评论发表成功')
  await loadComments()
}

async function likeComment(id) {
  if (!requireLogin()) return
  await api.comments.like(id)
  ElMessage.success('已点赞')
  await loadComments()
}

async function toggleInteraction(type) {
  if (!requireLogin()) return
  const result = await api.interactions.toggle({ videoId: Number(route.params.id), type })
  ElMessage.success(result?.message || '操作成功')
}

onMounted(loadAll)
onBeforeUnmount(() => hls?.destroy())
</script>

<template>
  <section v-if="loading" class="max-w-[1280px] mx-auto px-5 py-20 text-center text-giri-gray">视频加载中...</section>
  <section v-else-if="video" class="max-w-[1280px] mx-auto px-5 py-8 grid lg:grid-cols-[1fr_320px] gap-6">
    <div>
      <DanmakuLayer :list="danmakuList" :current-time="currentTime" @send="sendDanmaku">
        <video ref="videoEl" controls playsinline preload="metadata"
          class="w-full h-full object-contain" @timeupdate="currentTime = $event.target.currentTime" />
      </DanmakuLayer>

      <div class="giri-card p-6 mt-5">
        <h1 class="text-2xl font-bold mb-3">{{ video.title }}</h1>
        <div class="flex flex-wrap items-center gap-4 giri-muted mb-5">
          <span>UP主：{{ video.uploader }}</span>
          <span>{{ video.views }} 次播放</span>
          <span>{{ video.danmaku_count }} 条弹幕</span>
          <span>{{ formatTime(video.created_at) }}</span>
        </div>
        <p class="leading-7 text-giri-gray mb-6">{{ video.description || '这个视频暂时没有简介。' }}</p>
        <div class="flex flex-wrap gap-3">
          <button type="button" class="giri-btn-ghost" @click="toggleInteraction('like')"><Heart :size="17" />点赞</button>
          <button type="button" class="giri-btn-ghost" @click="toggleInteraction('coin')"><Coins :size="17" />投币</button>
          <button type="button" class="giri-btn-ghost" @click="toggleInteraction('favorite')"><Star :size="17" />收藏</button>
          <button type="button" class="giri-btn-ghost" @click="toggleInteraction('share')"><Share2 :size="17" />分享</button>
        </div>
      </div>

      <div class="giri-card p-6 mt-5">
        <h2 class="text-xl font-bold mb-5 flex items-center gap-2"><MessageCircle :size="20" class="text-giri-pink" />评论 {{ comments.length }}</h2>
        <div class="flex gap-3 mb-6">
          <el-input v-model="commentText" placeholder="发表一条友善的评论..." @keyup.enter="postComment" />
          <el-button type="primary" class="!bg-giri-pink !border-giri-pink" @click="postComment">发布</el-button>
        </div>
        <div v-if="!comments.length" class="text-center py-10 giri-muted">还没有评论，来做第一个吧</div>
        <div v-else class="space-y-5">
          <div v-for="item in comments" :key="item.id" class="flex gap-3">
            <div class="w-10 h-10 rounded-full bg-pink-100 text-giri-deep grid place-items-center font-bold shrink-0">{{ item.username?.charAt(0).toUpperCase() }}</div>
            <div class="flex-1">
              <p class="font-semibold text-sm">{{ item.username }} <span class="giri-muted font-normal ml-2">{{ formatTime(item.created_at) }}</span></p>
              <p class="mt-1 text-giri-dark">{{ item.content }}</p>
              <button type="button" class="flex items-center gap-1 text-xs giri-muted mt-2 hover:text-giri-pink" @click="likeComment(item.id)">
                <ThumbsUp :size="13" />{{ item.likes }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <aside class="space-y-5">
      <AmapPanel :location="video.location" :latitude="video.latitude" :longitude="video.longitude" />
      <div class="giri-card p-5">
        <h3 class="font-bold mb-4">相关推荐</h3>
        <div class="space-y-4">
          <VideoCard v-for="item in related" :key="item.id" :video="item" />
        </div>
      </div>
    </aside>
  </section>
</template>
