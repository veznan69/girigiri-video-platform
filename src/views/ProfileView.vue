<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import moment from 'moment'
import { User, ShoppingBag, Star, History, UploadCloud, Shield, Trash2, Video } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'
import { onCoverError, resolveCover } from '../utils/cover'

const router = useRouter()
const store = useUserStore()
const activeTab = ref('favorites')
const interactions = ref([])
const users = ref([])
const videos = ref([])
const loading = ref(false)

const entries = [
  { title: '我的订单', icon: ShoppingBag, to: '/orders', color: 'from-pink-400 to-giri-pink' },
  { title: '我的收藏', icon: Star, to: '/profile', color: 'from-amber-400 to-orange-500' },
  { title: '观看历史', icon: History, to: '/profile', color: 'from-sky-400 to-giri-blue' },
  { title: '投稿管理', icon: UploadCloud, to: '/upload', color: 'from-emerald-400 to-green-600' }
]

async function loadData() {
  loading.value = true
  try {
    const mine = await api.interactions.listMine()
    interactions.value = mine?.list || []
    if (store.isAdmin) {
      const [userData, videoData] = await Promise.all([
        api.users.list({ page: 1, pageSize: 20 }),
        api.videos.list({ page: 1, pageSize: 20 })
      ])
      users.value = userData?.list || []
      videos.value = videoData?.list || []
    }
  } finally {
    loading.value = false
  }
}

async function removeUser(id) {
  await ElMessageBox.confirm('确定删除该用户吗？', '提示', { type: 'warning' })
  await api.users.remove(id)
  ElMessage.success('用户已删除')
  loadData()
}

async function removeVideo(id) {
  await ElMessageBox.confirm('确定下架该视频吗？', '提示', { type: 'warning' })
  await api.videos.remove(id)
  ElMessage.success('视频已下架')
  loadData()
}

const formatTime = (value) => moment(value).format('YYYY-MM-DD HH:mm')

onMounted(loadData)
</script>

<template>
  <section class="giri-container py-8">
    <div class="grid md:grid-cols-[320px_1fr] gap-6">
      <aside class="giri-card p-6 h-fit">
        <div class="w-20 h-20 rounded-full bg-gradient-to-br from-giri-pink to-giri-blue text-white grid place-items-center text-3xl font-black mb-4">
          {{ store.displayName.charAt(0).toUpperCase() }}
        </div>
        <h2 class="text-2xl font-bold mb-1">{{ store.displayName }}</h2>
        <p class="giri-muted mb-3">{{ store.user?.email || '未设置邮箱' }}</p>
        <div class="flex gap-2 mb-6">
          <span class="giri-tag">{{ store.isAdmin ? '管理员' : '普通用户' }}</span>
          <span class="giri-tag !bg-sky-50 !text-sky-600">注册于 {{ formatTime(store.user?.createdAt) }}</span>
        </div>
        <el-button class="w-full" @click="ElMessage.info('资料编辑功能已在用户接口中提供')">编辑资料</el-button>
      </aside>

      <div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <button v-for="entry in entries" :key="entry.title" type="button" class="giri-card p-5 text-left hover:-translate-y-1 transition hover:shadow-float"
            @click="router.push(entry.to)">
            <span class="w-10 h-10 rounded-lg bg-gradient-to-br text-white grid place-items-center mb-3" :class="entry.color">
              <component :is="entry.icon" :size="20" />
            </span>
            <span class="block font-bold">{{ entry.title }}</span>
          </button>
        </div>

        <div class="giri-card p-6">
          <el-tabs v-model="activeTab">
            <el-tab-pane label="我的收藏 / 互动" name="favorites">
              <div v-if="!interactions.length" class="text-center py-14 text-giri-gray">还没有互动记录，去首页看看吧</div>
              <div v-else class="space-y-3">
                <div v-for="item in interactions" :key="item.id" class="flex items-center gap-4 p-3 rounded-lg hover:bg-giri-light">
                  <img :src="resolveCover(item.cover)" :alt="item.title" @error="onCoverError" class="w-28 h-16 object-cover rounded-lg" />
                  <div class="flex-1 min-w-0">
                    <p class="font-semibold truncate">{{ item.title }}</p>
                    <p class="giri-muted">{{ item.type === 'favorite' ? '已收藏' : item.type === 'like' ? '已点赞' : item.type }} · {{ formatTime(item.created_at) }}</p>
                  </div>
                  <button type="button" class="giri-btn-ghost !px-3 !py-1.5 text-sm" @click="router.push(`/video/${item.video_id}`)">观看</button>
                </div>
              </div>
            </el-tab-pane>

            <el-tab-pane v-if="store.isAdmin" label="用户管理" name="users">
              <el-table :data="users" size="small" stripe>
                <el-table-column prop="id" label="ID" width="70" />
                <el-table-column prop="username" label="用户名" />
                <el-table-column prop="email" label="邮箱" />
                <el-table-column prop="role" label="角色" width="100" />
                <el-table-column label="操作" width="90">
                  <template #default="{ row }">
                    <el-button link type="danger" :icon="Trash2" @click="removeUser(row.id)" />
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>

            <el-tab-pane v-if="store.isAdmin" label="视频审核" name="videos">
              <el-table :data="videos" size="small" stripe>
                <el-table-column prop="id" label="ID" width="70" />
                <el-table-column prop="title" label="标题" show-overflow-tooltip />
                <el-table-column prop="views" label="播放量" width="100" />
                <el-table-column label="操作" width="90">
                  <template #default="{ row }">
                    <el-button link type="danger" :icon="Video" @click="removeVideo(row.id)" />
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
          </el-tabs>
        </div>
      </div>
    </div>
  </section>
</template>
