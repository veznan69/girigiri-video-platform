<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import Hls from 'hls.js'
import moment from 'moment'
import { MessageCircle, ThumbsUp } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'
import DanmakuLayer from '../components/DanmakuLayer.vue'
import VideoTitleBar from '../components/VideoTitleBar.vue'
import InteractionBar from '../components/InteractionBar.vue'
import UpInfoCard from '../components/UpInfoCard.vue'
import DanmakuListPanel from '../components/DanmakuListPanel.vue'
import RelatedList from '../components/RelatedList.vue'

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
const autoplay = ref(false)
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

function seek(time) {
  if (!videoEl.value) return
  videoEl.value.currentTime = Number(time) || 0
  currentTime.value = videoEl.value.currentTime
}

function goRelated(id) {
  router.push(`/video/${id}`)
}

function onVideoEnded() {
  if (autoplay.value && related.value.length) goRelated(related.value[0].id)
}

onMounted(loadAll)
onBeforeUnmount(() => hls?.destroy())
</script>

<template>
  <section v-if="loading" class="giri-container py-20 text-center text-giri-subtle">视频加载中...</section>
  <section v-else-if="video" class="giri-container py-5 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
    <div class="min-w-0">
      <VideoTitleBar :video="video" />

      <DanmakuLayer :list="danmakuList" :current-time="currentTime" @send="sendDanmaku">
        <video ref="videoEl" controls playsinline preload="metadata"
          class="w-full h-full object-contain" @timeupdate="currentTime = $event.target.currentTime" @ended="onVideoEnded" />
      </DanmakuLayer>

      <div class="bg-white border border-giri-border rounded-lg mt-4 p-4">
        <InteractionBar @interact="toggleInteraction" />
        <p class="leading-7 text-giri-gray pt-3 border-t border-giri-border">{{ video.description || '这个视频暂时没有简介。' }}</p>
      </div>

      <div class="bg-white border border-giri-border rounded-lg mt-4 p-5">
        <h2 class="text-lg font-bold mb-5 flex items-center gap-2"><MessageCircle :size="19" class="text-giri-pink" />评论 {{ comments.length }}</h2>
        <div class="flex gap-3 mb-6">
          <el-input v-model="commentText" placeholder="发表一条友善的评论..." @keyup.enter="postComment" />
          <el-button type="primary" class="!bg-giri-pink !border-giri-pink !rounded-lg" @click="postComment">发布</el-button>
        </div>
        <div v-if="!comments.length" class="text-center py-10 text-giri-subtle">还没有评论，来做第一个吧</div>
        <div v-else class="space-y-5">
          <div v-for="item in comments" :key="item.id" class="flex gap-3">
            <div class="w-10 h-10 rounded-full bg-pink-100 text-giri-deep grid place-items-center font-bold shrink-0">{{ item.username?.charAt(0).toUpperCase() }}</div>
            <div class="flex-1">
              <p class="font-semibold text-sm"><RouterLink :to="`/user/${item.user_id}`" class="hover:text-giri-pink">{{ item.username }}</RouterLink> <span class="text-giri-subtle font-normal ml-2">{{ formatTime(item.created_at) }}</span></p>
              <p class="mt-1 text-giri-dark">{{ item.content }}</p>
              <button type="button" class="flex items-center gap-1 text-xs text-giri-subtle mt-2 hover:text-giri-pink" @click="likeComment(item.id)">
                <ThumbsUp :size="13" />{{ item.likes }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <aside class="space-y-4 lg:sticky lg:top-20 self-start">
      <UpInfoCard :video="video" />
      <DanmakuListPanel :list="danmakuList" @seek="seek" />
      <RelatedList :items="related" :autoplay="autoplay" @select="goRelated" @toggle-autoplay="autoplay = $event" />
    </aside>
  </section>
</template>
