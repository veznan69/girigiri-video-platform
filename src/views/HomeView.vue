<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, SlidersHorizontal, Flame, Clock3, Sparkles } from 'lucide-vue-next'
import { api } from '../api'
import VideoCard from '../components/VideoCard.vue'

const route = useRoute()
const router = useRouter()
const videos = ref([])
const categories = ref([])
const total = ref(0)
const loading = ref(false)

const filters = reactive({
  q: route.query.q || '',
  category: route.query.category || '',
  sort: route.query.sort || 'latest'
})

const sorts = [
  { value: 'latest', label: '最新发布', icon: Clock3 },
  { value: 'views', label: '最多播放', icon: Flame },
  { value: 'danmaku', label: '弹幕最多', icon: Sparkles }
]

async function loadVideos() {
  loading.value = true
  try {
    const data = await api.videos.list({ q: filters.q, category: filters.category, sort: filters.sort, pageSize: 18 })
    videos.value = data?.list || []
    total.value = data?.total || 0
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  router.replace({
    query: {
      q: filters.q || undefined,
      category: filters.category || undefined,
      sort: filters.sort === 'latest' ? undefined : filters.sort
    }
  })
}

function chooseCategory(name) {
  filters.category = filters.category === name ? '' : name
  applyFilters()
}

watch(() => route.query, (query) => {
  filters.q = query.q || ''
  filters.category = query.category || ''
  filters.sort = query.sort || 'latest'
  loadVideos()
}, { deep: true })

onMounted(async () => {
  try {
    categories.value = await api.videos.categories()
  } catch (error) {
    console.error('[categories]', error)
  }
  await loadVideos()
})
</script>

<template>
  <section class="max-w-[1280px] mx-auto px-5 py-8">
    <div class="hero-gradient rounded-card text-white p-8 md:p-12 shadow-float mb-8 overflow-hidden relative">
      <div class="absolute right-8 top-6 w-28 h-28 rounded-full border-4 border-white/20 float-soft hidden md:block"></div>
      <div class="relative">
        <p class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-bold mb-4"><Sparkles :size="14" />发现积极、有趣、有温度的内容</p>
        <h1 class="text-3xl md:text-4xl font-black mb-3">和有趣的人，看见更大的世界</h1>
        <p class="opacity-90 max-w-xl leading-7">知识科普、生活记录、动画影音、学习教程——在 girigiri，每一份创作都值得被看见。</p>
        <div class="flex flex-wrap gap-3 mt-6">
          <span class="px-4 py-2 rounded-full bg-white/20 text-sm">🎬 视频播放</span>
          <span class="px-4 py-2 rounded-full bg-white/20 text-sm">💬 弹幕互动</span>
          <span class="px-4 py-2 rounded-full bg-white/20 text-sm">📤 投稿上传</span>
        </div>
      </div>
    </div>

    <div class="giri-card p-5 mb-8">
      <div class="flex flex-wrap items-center gap-3 mb-4">
        <SlidersHorizontal :size="18" class="text-giri-pink" />
        <span class="font-bold">分区浏览</span>
        <span class="giri-muted">共 {{ total }} 个视频</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="px-4 py-2 rounded-full border text-sm transition"
          :class="!filters.category ? 'bg-giri-pink text-white border-giri-pink' : 'bg-white border-giri-border hover:border-giri-pink hover:text-giri-pink'"
          @click="chooseCategory('')">全部</button>
        <button v-for="item in categories" :key="item.id" type="button"
          class="px-4 py-2 rounded-full border text-sm transition"
          :class="filters.category === item.name ? 'bg-giri-pink text-white border-giri-pink' : 'bg-white border-giri-border hover:border-giri-pink hover:text-giri-pink'"
          @click="chooseCategory(item.name)">{{ item.name }}</button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-3 mb-6">
      <div class="relative flex-1 min-w-[240px]">
        <input v-model="filters.q" type="search" placeholder="搜索标题、简介或 UP 主"
          class="w-full h-11 pl-11 pr-4 rounded-xl border border-giri-border outline-none focus:border-giri-pink bg-white" />
        <Search :size="18" class="absolute left-4 top-3.5 text-giri-gray" />
      </div>
      <el-button type="primary" class="!bg-giri-pink !border-giri-pink" @click="applyFilters">搜索</el-button>
      <div class="flex gap-2">
        <button v-for="item in sorts" :key="item.value" type="button"
          class="flex items-center gap-1 px-3 py-2 rounded-lg text-sm border transition"
          :class="filters.sort === item.value ? 'border-giri-pink text-giri-pink bg-pink-50' : 'border-giri-border bg-white'"
          @click="filters.sort = item.value; applyFilters()">
          <component :is="item.icon" :size="15" />{{ item.label }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="text-center py-16 text-giri-gray">视频加载中...</div>
    <div v-else-if="!videos.length" class="giri-card text-center py-20 text-giri-gray">没有找到匹配的视频，换个关键词试试吧</div>
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      <VideoCard v-for="video in videos" :key="video.id" :video="video" />
    </div>
  </section>
</template>
