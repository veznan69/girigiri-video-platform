<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import ChannelBar from '../components/ChannelBar.vue'
import HeroCarousel from '../components/HeroCarousel.vue'
import FloatingTools from '../components/FloatingTools.vue'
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

function chooseSort(value) {
  filters.sort = value
  applyFilters()
}

function shuffleVideos() {
  videos.value = [...videos.value].sort(() => Math.random() - 0.5)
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
  <section>
    <div class="giri-container py-4">
      <ChannelBar :categories="categories" :active-category="filters.category" :active-sort="filters.sort"
        @choose-category="chooseCategory" @choose-sort="chooseSort" />

      <div class="grid grid-cols-12 gap-5 mt-4 main-content-grid">
        <div class="col-span-12 lg:col-span-5 h-full min-h-0">
          <HeroCarousel :videos="videos.slice(0, 5)" />
        </div>

        <div class="col-span-12 lg:col-span-7 h-full min-h-0">
          <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-3 grid-rows-2 gap-3 h-full">
            <div v-for="n in 6" :key="n" class="giri-skeleton rounded-lg"></div>
          </div>
          <div v-else-if="!videos.length" class="giri-card text-center py-20 text-giri-subtle h-full grid place-items-center">没有找到匹配的视频，换个关键词试试吧</div>
          <div v-else class="grid grid-cols-2 lg:grid-cols-3 grid-rows-2 gap-x-3 gap-y-3 h-full">
            <VideoCard v-for="video in videos.slice(0, 6)" :key="video.id" :video="video" fill />
          </div>
        </div>
      </div>

      <div v-if="videos.length > 6" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mt-5">
        <VideoCard v-for="video in videos.slice(6)" :key="video.id" :video="video" />
      </div>

      <FloatingTools @shuffle="shuffleVideos" />
    </div>
  </section>
</template>

<style scoped>
/* 让轮播与两排卡片共同填满首屏剩余高度：视口高 - banner(120) - 频道栏区(约 130) - 页脚(109) - 内边距(32) */
.main-content-grid {
  height: calc(100vh - 391px);
  min-height: 360px;
  max-height: 680px;
}
@media (max-width: 1023px) {
  /* 窄屏时轮播与卡片改为上下堆叠，恢复内容自然高度 */
  .main-content-grid { height: auto; }
}
</style>
