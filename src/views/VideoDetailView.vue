<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import Hls from 'hls.js'
import moment from 'moment'
import { MessageCircle, ThumbsUp } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'
import DanmakuLayer from '../components/DanmakuLayer.vue'
import PlayerControls from '../components/PlayerControls.vue'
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
const playerRef = ref(null)
const autoplay = ref(false)

const playing = ref(false)
const duration = ref(0)
const volume = ref(1)
const muted = ref(false)
const playbackRate = ref(1)
const levels = ref([])
const currentLevel = ref(-1)
const danmakuVisible = ref(true)
const danmakuSettings = reactive({ opacity: 1, fontSize: 20, speed: 8, area: 'full' })
const blockedKeywords = ref([])
const interactionState = reactive({})
const isFullscreen = ref(false)
const isWide = ref(false)
const pendingNext = ref(null)
const countdown = ref(0)
const commentSort = ref('hot')

let hls = null
let listenersBound = false
let autoplayTimer = null
let masterUrl = ''

const formatTime = (value) => moment(value).fromNow()
const requireLogin = () => {
  if (!store.isLogin) {
    router.push(`/auth?redirect=${encodeURIComponent(route.fullPath)}`)
    return false
  }
  return true
}

async function loadComments() {
  const data = await api.comments.list(route.params.id, { sort: commentSort.value })
  comments.value = Array.isArray(data) ? data : []
}

async function setCommentSort(sort) {
  if (commentSort.value === sort) return
  commentSort.value = sort
  await loadComments()
}

async function loadDanmaku() {
  const data = await api.danmaku.list(route.params.id)
  danmakuList.value = Array.isArray(data) ? data : []
}

async function loadInteractionState() {
  Object.keys(interactionState).forEach((key) => delete interactionState[key])
  if (!store.isLogin) return
  const data = await api.interactions.listMine()
  const list = Array.isArray(data?.list) ? data.list : []
  list.forEach((item) => {
    if (Number(item.video_id) === Number(route.params.id)) {
      interactionState[item.type] = true
    }
  })
}

function syncMediaState() {
  if (!videoEl.value) return
  currentTime.value = Number(videoEl.value.currentTime) || 0
  duration.value = Number(videoEl.value.duration) || 0
  volume.value = Number(videoEl.value.volume)
  muted.value = Boolean(videoEl.value.muted)
  playbackRate.value = Number(videoEl.value.playbackRate) || 1
}

const onPlay = () => { playing.value = true }
const onPause = () => { playing.value = false }

function bindMediaEvents() {
  if (!videoEl.value || listenersBound) return
  videoEl.value.addEventListener('loadedmetadata', syncMediaState)
  videoEl.value.addEventListener('durationchange', syncMediaState)
  videoEl.value.addEventListener('volumechange', syncMediaState)
  videoEl.value.addEventListener('ratechange', syncMediaState)
  videoEl.value.addEventListener('play', onPlay)
  videoEl.value.addEventListener('pause', onPause)
  listenersBound = true
}

function unbindMediaEvents() {
  if (!videoEl.value || !listenersBound) return
  videoEl.value.removeEventListener('loadedmetadata', syncMediaState)
  videoEl.value.removeEventListener('durationchange', syncMediaState)
  videoEl.value.removeEventListener('volumechange', syncMediaState)
  videoEl.value.removeEventListener('ratechange', syncMediaState)
  videoEl.value.removeEventListener('play', onPlay)
  videoEl.value.removeEventListener('pause', onPause)
  listenersBound = false
}

function levelLabel(level, index) {
  const height = Number(level.height) || 0
  const name = String(level.name || '').trim()
  if (name.includes('原画') || index === 0) return '原画质'
  if (/^\d+[pP]$/.test(name)) return name.toUpperCase()
  if (name) return name
  return height ? `${height}P` : `画质 ${index + 1}`
}

function applyLevels(rawLevels) {
  levels.value = rawLevels.map((level, index) => ({
    index,
    label: levelLabel(level, index),
    uri: level.uri || ''
  }))
}

async function loadMasterLevels(source) {
  if (!source || !String(source).includes('.m3u8')) return
  try {
    const response = await fetch(source)
    if (!response.ok) return
    const lines = (await response.text()).split(/\r?\n/)
    const parsed = []
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index].trim()
      if (!line.startsWith('#EXT-X-STREAM-INF:')) continue
      const uri = (lines[index + 1] || '').trim()
      if (!uri || uri.startsWith('#')) continue
      const name = line.match(/NAME="([^"]+)"/)?.[1] || ''
      const height = Number(line.match(/RESOLUTION=\d+x(\d+)/)?.[1]) || 0
      parsed.push({ index: parsed.length, name, height, uri })
    }
    if (parsed.length) applyLevels(parsed)
  } catch (error) {
    console.warn('[hls master]', error)
  }
}

function initPlayer() {
  const source = video.value.m3u8_url || video.value.source_url
  if (!source || !videoEl.value) return
  bindMediaEvents()
  masterUrl = source
  loadMasterLevels(source)
  if (videoEl.value.canPlayType('application/vnd.apple.mpegurl')) {
    videoEl.value.src = source
    return
  }
  if (Hls.isSupported()) {
    hls = new Hls()
    hls.on(Hls.Events.LEVELS_UPDATED, (_event, data) => applyLevels(data.levels || []))
    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      if (data.levels?.length) applyLevels(data.levels)
    })
    hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
      currentLevel.value = Number(data.level) || 0
    })
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) console.error('[hls fatal]', data)
    })
    hls.loadSource(source)
    hls.attachMedia(videoEl.value)
    return
  }
  videoEl.value.src = source
}

async function loadAll() {
  loading.value = true
  hls?.destroy()
  hls = null
  unbindMediaEvents()
  levels.value = []
  currentLevel.value = -1
  masterUrl = ''
  try {
    const data = await api.videos.detail(route.params.id)
    video.value = data.video
    related.value = data.related || []
    await Promise.all([loadComments(), loadDanmaku(), loadInteractionState()])
  } finally {
    loading.value = false
  }
  await nextTick()
  initPlayer()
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
  const data = await api.comments.like(id)
  ElMessage.success(data?.active === false ? '已取消点赞' : '已点赞')
  await loadComments()
}

async function toggleInteraction(type) {
  if (!requireLogin()) return
  const result = await api.interactions.toggle({ videoId: Number(route.params.id), type })
  interactionState[type] = Boolean(result?.active)
  ElMessage.success(result?.message || (result?.active ? '操作成功' : '已取消'))
}

async function togglePlay() {
  if (!videoEl.value) return
  if (videoEl.value.paused) {
    try { await videoEl.value.play() } catch { /* 浏览器可能阻止自动播放 */ }
  } else {
    videoEl.value.pause()
  }
}

function seek(time) {
  if (!videoEl.value) return
  videoEl.value.currentTime = Number(time) || 0
  currentTime.value = videoEl.value.currentTime
}

function setVolume(value) {
  const next = Number(value)
  volume.value = next
  if (!videoEl.value) return
  videoEl.value.volume = next
  if (next > 0) {
    videoEl.value.muted = false
    muted.value = false
  }
}

function toggleMute() {
  if (!videoEl.value) return
  muted.value = !muted.value
  videoEl.value.muted = muted.value
}

function setPlaybackRate(value) {
  const next = Number(value) || 1
  playbackRate.value = next
  if (videoEl.value) videoEl.value.playbackRate = next
}

function selectLevel(index) {
  const next = Number(index)
  currentLevel.value = next
  if (hls) {
    hls.currentLevel = next
    return
  }
  const selected = levels.value.find((level) => level.index === next)
  if (!selected?.uri || !videoEl.value || !masterUrl) return
  const wasPlaying = !videoEl.value.paused
  const position = videoEl.value.currentTime || 0
  const nextSrc = new URL(selected.uri, new URL(masterUrl, window.location.origin)).href
  videoEl.value.src = nextSrc
  videoEl.value.currentTime = position
  if (wasPlaying) videoEl.value.play().catch(() => {})
}

function clearAutoplayTimer() {
  if (autoplayTimer) {
    clearInterval(autoplayTimer)
    autoplayTimer = null
  }
}

function goRelated(id) {
  clearAutoplayTimer()
  pendingNext.value = null
  countdown.value = 0
  router.push(`/video/${id}`)
}

function cancelNext() {
  clearAutoplayTimer()
  pendingNext.value = null
  countdown.value = 0
  ElMessage.info('已取消自动播放')
}

function onVideoEnded() {
  playing.value = false
  clearAutoplayTimer()
  if (!autoplay.value || !related.value.length) return
  pendingNext.value = related.value[0]
  countdown.value = 5
  autoplayTimer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value > 0) return
    const next = pendingNext.value
    clearAutoplayTimer()
    pendingNext.value = null
    countdown.value = 0
    if (next) goRelated(next.id)
  }, 1000)
}

onMounted(loadAll)
onBeforeUnmount(() => {
  clearAutoplayTimer()
  unbindMediaEvents()
  hls?.destroy()
})
</script>

<template>
  <section v-if="loading" class="giri-container py-20 text-center text-giri-subtle">视频加载中...</section>
  <section v-else-if="video" class="giri-container py-5 grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
    <div class="min-w-0">
      <VideoTitleBar :video="video" />

      <DanmakuLayer ref="playerRef" :list="danmakuList" :current-time="currentTime"
        :playing="playing" :danmaku-visible="danmakuVisible" :danmaku-settings="danmakuSettings"
        :blocked-keywords="blockedKeywords"
        :is-fullscreen="isFullscreen" :is-wide="isWide"
        @update:is-fullscreen="isFullscreen = $event" @update:is-wide="isWide = $event">
        <video ref="videoEl" playsinline preload="metadata" class="w-full h-full object-contain"
          @click="togglePlay" @timeupdate="currentTime = $event.target.currentTime" @ended="onVideoEnded" />
        <template #controls="{ visibleCount }">
          <PlayerControls :playing="playing" :current-time="currentTime" :duration="duration"
            :volume="volume" :muted="muted" :playback-rate="playbackRate"
            :levels="levels" :current-level="currentLevel" :danmaku-visible="danmakuVisible"
            :danmaku-count="visibleCount" :danmaku-settings="danmakuSettings"
            :is-fullscreen="isFullscreen" :is-wide="isWide"
            @toggle-play="togglePlay" @seek="seek" @update:volume="setVolume"
            @toggle-mute="toggleMute" @update:playback-rate="setPlaybackRate"
            @select-level="selectLevel" @update:danmaku-visible="danmakuVisible = $event"
            @update:danmaku-settings="Object.assign(danmakuSettings, $event)"
            @toggle-fullscreen="playerRef?.toggleFullscreen()" @toggle-wide="playerRef?.toggleWide()"
            @send="sendDanmaku" />
        </template>
      </DanmakuLayer>

      <div class="bg-white border border-giri-border rounded-lg mt-4 p-4">
        <InteractionBar :state="interactionState" @interact="toggleInteraction" />
        <p class="leading-7 text-giri-gray pt-3 border-t border-giri-border">{{ video.description || '这个视频暂时没有简介。' }}</p>
      </div>

      <div class="bg-white border border-giri-border rounded-lg mt-4 p-5">
        <div class="flex flex-wrap items-center gap-3 mb-4">
          <h2 class="text-lg font-bold flex items-center gap-2"><MessageCircle :size="19" class="text-giri-pink" />评论 {{ comments.length }}</h2>
          <div class="ml-auto flex items-center gap-1 text-xs">
            <button type="button" class="rounded-md px-2 py-1 transition"
              :class="commentSort === 'hot' ? 'bg-pink-50 text-giri-pink font-semibold' : 'text-giri-subtle hover:text-giri-pink'"
              @click="setCommentSort('hot')">最热</button>
            <button type="button" class="rounded-md px-2 py-1 transition"
              :class="commentSort === 'time' ? 'bg-pink-50 text-giri-pink font-semibold' : 'text-giri-subtle hover:text-giri-pink'"
              @click="setCommentSort('time')">最新</button>
          </div>
        </div>
        <div class="flex gap-3 mb-6">
          <el-input v-model="commentText" placeholder="发表一条友善的评论..." @keyup.enter="postComment" />
          <el-button type="primary" class="!bg-giri-pink !border-giri-pink !rounded-lg" @click="postComment">发布</el-button>
        </div>
        <div v-if="!comments.length" class="text-center py-10 text-giri-subtle">还没有评论，来做第一个吧</div>
        <div v-else class="space-y-5">
          <div v-for="(item, index) in comments" :key="item.id" class="flex gap-3">
            <div class="w-10 h-10 rounded-full bg-pink-100 text-giri-deep grid place-items-center font-bold shrink-0">{{ item.username?.charAt(0).toUpperCase() }}</div>
            <div class="flex-1">
              <p class="font-semibold text-sm">
                <RouterLink :to="`/user/${item.user_id}`" class="hover:text-giri-pink">{{ item.username }}</RouterLink>
                <span v-if="commentSort === 'hot' && index < 3" class="ml-2 rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-normal text-giri-pink">热点</span>
                <span class="text-giri-subtle font-normal ml-2">{{ formatTime(item.created_at) }}</span>
              </p>
              <p class="mt-1 text-[11px] text-giri-subtle">IP 属地：{{ item.ip_region || '未知属地' }}</p>
              <p class="mt-1 text-giri-dark">{{ item.content }}</p>
              <button type="button" class="flex items-center gap-1 text-xs mt-2 transition"
                :class="item.myLiked ? 'text-giri-pink' : 'text-giri-subtle hover:text-giri-pink'"
                @click="likeComment(item.id)">
                <ThumbsUp :size="13" />{{ item.likes }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <aside class="space-y-4 lg:sticky lg:top-20 self-start">
      <UpInfoCard :video="video" />
      <DanmakuListPanel :list="danmakuList" @seek="seek" @update:blocked-keywords="blockedKeywords = $event" />
      <RelatedList :items="related" :autoplay="autoplay" :pending-next="pendingNext" :countdown="countdown"
        @select="goRelated" @toggle-autoplay="autoplay = $event" @cancel-next="cancelNext" />
    </aside>
  </section>
</template>
