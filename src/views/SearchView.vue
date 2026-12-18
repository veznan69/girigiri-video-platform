<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search } from 'lucide-vue-next'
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
  sort: route.query.sort || 'latest',
  page: Number(route.query.page) || 1
})
const pageSize = 18

const sortOptions = [
  { value: 'latest', label: '最新发布' },
  { value: 'views', label: '播放最多' },
  { value: 'danmaku', label: '弹幕最多' }
]

async function loadVideos() {
  loading.value = true
  try {
    const data = await api.videos.list({
      q: filters.q || undefined,
      category: filters.category || undefined,
      sort: filters.sort,
      page: filters.page,
      pageSize
    })
    videos.value = data?.list || []
    total.value = Number(data?.total) || 0
  } finally {
    loading.value = false
  }
}

function submitSearch() {
  filters.page = 1
  applyQuery()
}

function applyQuery() {
  router.replace({
    query: {
      q: filters.q || undefined,
      category: filters.category || undefined,
      sort: filters.sort === 'latest' ? undefined : filters.sort,
      page: filters.page > 1 ? String(filters.page) : undefined
    }
  })
}

function setSort(value) {
  filters.sort = value
  filters.page = 1
  applyQuery()
}

function setCategory(value) {
  filters.category = filters.category === value ? '' : value
  filters.page = 1
  applyQuery()
}

function onPageChange(page) {
  filters.page = page
  applyQuery()
}

watch(() => route.query, (query) => {
  filters.q = query.q || ''
  filters.category = query.category || ''
  filters.sort = query.sort || 'latest'
  filters.page = Number(query.page) || 1
  loadVideos()
}, { deep: true })

onMounted(async () => {
  try {
    categories.value = await api.videos.categories()
  } catch {
    categories.value = []
  }
  await loadVideos()
})
</script>

<template>
  <section class="giri-container py-8">
    <div class="giri-card p-5 mb-5">
      <form class="flex gap-3" @submit.prevent="submitSearch">
        <el-input v-model="filters.q" placeholder="搜索视频、UP主、分区..." clearable size="large" />
        <button type="submit" class="giri-btn-primary !px-6">
          <Search :size="17" />搜索
        </button>
      </form>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" class="giri-channel-pill" :class="{ 'is-active': !filters.category }" @click="setCategory('')">全部</button>
        <button v-for="item in categories" :key="item.id" type="button" class="giri-channel-pill"
          :class="{ 'is-active': filters.category === item.name }" @click="setCategory(item.name)">
          {{ item.name }}
        </button>
        <select v-model="filters.sort" class="ml-auto rounded-lg border border-giri-border bg-white px-3 py-2 text-sm outline-none focus:border-giri-pink"
          @change="setSort(filters.sort)">
          <option v-for="item in sortOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
        </select>
      </div>
    </div>

    <div class="mb-4 flex items-baseline gap-2">
      <h1 class="text-xl font-black">{{ filters.q ? `“${filters.q}” 的搜索结果` : '全部视频' }}</h1>
      <span class="text-sm text-giri-subtle">共 {{ total }} 条</span>
    </div>

    <div v-if="loading" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <div v-for="n in 10" :key="n" class="giri-skeleton aspect-[4/3] rounded-card"></div>
    </div>
    <div v-else-if="!videos.length" class="giri-card text-center py-20 text-giri-subtle">
      没有找到匹配的视频，换个关键词或筛选条件试试吧
    </div>
    <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <VideoCard v-for="video in videos" :key="video.id" :video="video" />
    </div>

    <div v-if="total > pageSize" class="mt-6 flex justify-center">
      <el-pagination background layout="prev, pager, next" :total="total" :page-size="pageSize"
        :current-page="filters.page" @current-change="onPageChange" />
    </div>
  </section>
</template>
