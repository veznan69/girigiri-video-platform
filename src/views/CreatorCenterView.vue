<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import { ArrowRight, BarChart3, Eye, Heart, MessageCircle, ThumbsUp, UploadCloud, Users, Video } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'
import { onCoverError, resolveCover } from '../utils/cover'
import CreatorSidebar from '../components/creator/CreatorSidebar.vue'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const active = computed(() => String(route.query.tab || 'overview'))
const profile = ref(null)
const stats = ref({})
const interactions = ref([])
const followers = ref([])
const following = ref([])
const loading = ref(false)
const settings = reactive({ bio: '', banner: '' })

const titles = {
  overview: '创作中心',
  works: '作品管理',
  data: '数据中心',
  interactions: '互动管理',
  fans: '粉丝管理',
  settings: '创作设置'
}

const statCards = computed(() => [
  { label: '投稿', value: stats.value.videos || 0, icon: Video },
  { label: '播放', value: stats.value.views || 0, icon: Eye },
  { label: '获赞', value: stats.value.likes || 0, icon: ThumbsUp },
  { label: '评论', value: stats.value.comments || 0, icon: MessageCircle },
  { label: '粉丝', value: stats.value.followers || 0, icon: Users },
  { label: '关注', value: stats.value.following || 0, icon: Heart }
])

const interactionLabels = { like: '点赞', coin: '投币', favorite: '收藏', share: '分享' }

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}

function formatTime(value) {
  return value ? moment(value).format('YYYY-MM-DD HH:mm') : ''
}

async function loadProfile() {
  if (!store.user?.id) return
  const data = await api.users.profile(store.user.id)
  profile.value = data
  stats.value = data?.stats || {}
  settings.bio = data?.user?.bio || ''
  settings.banner = data?.user?.banner || ''
}

async function loadPanel() {
  loading.value = true
  try {
    await loadProfile()
    if (active.value === 'interactions') {
      const data = await api.interactions.listMine()
      interactions.value = data?.list || []
    } else if (active.value === 'fans') {
      const [followerData, followingData] = await Promise.allSettled([
        api.users.followers(store.user.id),
        api.users.following(store.user.id)
      ])
      followers.value = followerData.status === 'fulfilled' ? (followerData.value?.list || []) : []
      following.value = followingData.status === 'fulfilled' ? (followingData.value?.list || []) : []
    }
  } catch {
    // 拦截器已统一提示
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  try {
    const data = await api.users.update(store.user.id, {
      bio: settings.bio.trim(),
      banner: settings.banner.trim()
    })
    store.user = { ...store.user, ...data }
    ElMessage.success('创作设置已保存')
  } catch {
    // 拦截器已统一提示
  }
}

watch(active, loadPanel)
onMounted(loadPanel)
</script>

<template>
  <section class="giri-container py-8">
    <div class="grid md:grid-cols-[220px_minmax(0,1fr)] gap-6">
      <CreatorSidebar :active="active" />

      <div class="min-w-0 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-2xl font-black">{{ titles[active] || '创作中心' }}</h1>
            <p class="giri-muted mt-1">欢迎回来，{{ store.displayName }}</p>
          </div>
          <button v-if="active !== 'submit'" type="button" class="giri-btn-primary" @click="router.push('/upload/submit')">
            <UploadCloud :size="16" />视频投稿
          </button>
        </div>

        <div v-if="loading" class="giri-card p-10 text-center text-giri-subtle">正在加载创作数据...</div>

        <template v-else>
          <div v-if="active === 'overview' || active === 'data'" class="space-y-5">
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div v-for="card in statCards" :key="card.label" class="giri-card p-5">
                <div class="flex items-center gap-2 text-giri-subtle text-xs">
                  <component :is="card.icon" :size="15" class="text-giri-pink" />{{ card.label }}
                </div>
                <p class="mt-2 text-2xl font-black tabular-nums">{{ formatCount(card.value) }}</p>
              </div>
            </div>

            <div v-if="active === 'overview'" class="giri-card p-6">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 class="font-bold text-lg">开始创作</h2>
                  <p class="giri-muted mt-1 text-sm">上传视频后会自动生成多画质 HLS 与候选封面。</p>
                </div>
                <button type="button" class="giri-btn-primary" @click="router.push('/upload/submit')">
                  立即投稿 <ArrowRight :size="15" />
                </button>
              </div>
              <div class="mt-5 border-t border-giri-border pt-4 flex flex-wrap gap-3">
                <button type="button" class="giri-btn-ghost !py-2" @click="router.push('/upload?tab=works')">查看作品</button>
                <button type="button" class="giri-btn-ghost !py-2" @click="router.push('/upload?tab=data')">数据中心</button>
                <button type="button" class="giri-btn-ghost !py-2" @click="router.push(`/user/${store.user?.id}`)">我的空间</button>
              </div>
            </div>

            <div v-else class="giri-card p-6">
              <h2 class="font-bold text-lg mb-4 flex items-center gap-2"><BarChart3 :size="18" class="text-giri-pink" />数据概览</h2>
              <div class="space-y-3">
                <div v-for="card in statCards.slice(0, 4)" :key="card.label">
                  <div class="flex justify-between text-xs mb-1"><span>{{ card.label }}</span><span>{{ formatCount(card.value) }}</span></div>
                  <div class="h-2 rounded-full bg-giri-light overflow-hidden">
                    <div class="h-full rounded-full bg-giri-pink" :style="{ width: `${Math.min(100, Math.max(4, Number(card.value) || 0))}%` }"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else-if="active === 'works'" class="giri-card p-6">
            <h2 class="font-bold text-lg mb-4">我的投稿（{{ profile?.videos?.length || 0 }}）</h2>
            <div v-if="!profile?.videos?.length" class="text-center py-14 text-giri-subtle">还没有投稿，先上传一个视频吧</div>
            <div v-else class="space-y-3">
              <div v-for="video in profile.videos" :key="video.id" class="flex items-center gap-4 rounded-lg border border-giri-border p-3">
                <RouterLink :to="`/video/${video.id}`" class="w-28 h-16 shrink-0 overflow-hidden rounded-md bg-giri-dark">
                  <img :src="resolveCover(video.cover)" :alt="video.title" @error="onCoverError" class="w-full h-full object-cover" />
                </RouterLink>
                <div class="min-w-0 flex-1">
                  <p class="font-semibold truncate">{{ video.title }}</p>
                  <p class="text-xs text-giri-subtle mt-1">{{ video.category_name || '未分区' }} · {{ formatTime(video.created_at) }}</p>
                </div>
                <div class="hidden sm:flex items-center gap-4 text-xs text-giri-subtle">
                  <span class="flex items-center gap-1"><Eye :size="13" />{{ formatCount(video.views) }}</span>
                  <span class="flex items-center gap-1"><MessageCircle :size="13" />{{ formatCount(video.danmaku_count) }}</span>
                </div>
                <button type="button" class="giri-btn-ghost !px-3 !py-1.5 !text-xs" @click="router.push(`/video/${video.id}`)">查看</button>
              </div>
            </div>
          </div>

          <div v-else-if="active === 'interactions'" class="giri-card p-6">
            <h2 class="font-bold text-lg mb-4">互动管理（{{ interactions.length }}）</h2>
            <div v-if="!interactions.length" class="text-center py-14 text-giri-subtle">还没有互动记录</div>
            <div v-else class="space-y-3">
              <div v-for="item in interactions" :key="item.id" class="flex items-center gap-4 rounded-lg bg-giri-light p-3">
                <img :src="resolveCover(item.cover)" :alt="item.title" @error="onCoverError" class="w-24 h-14 rounded-md object-cover" />
                <div class="min-w-0 flex-1">
                  <p class="font-semibold truncate">{{ item.title }}</p>
                  <p class="text-xs text-giri-subtle mt-1">{{ interactionLabels[item.type] || item.type }} · {{ formatTime(item.created_at) }}</p>
                </div>
                <button type="button" class="giri-btn-ghost !px-3 !py-1.5 !text-xs" @click="router.push(`/video/${item.video_id}`)">观看</button>
              </div>
            </div>
          </div>

          <div v-else-if="active === 'fans'" class="grid md:grid-cols-2 gap-5">
            <div class="giri-card p-6">
              <h2 class="font-bold text-lg mb-4">粉丝（{{ followers.length }}）</h2>
              <div v-if="!followers.length" class="text-center py-10 text-sm text-giri-subtle">暂时还没有粉丝</div>
              <div v-else class="space-y-3">
                <RouterLink v-for="user in followers" :key="user.id" :to="`/user/${user.id}`"
                  class="flex items-center gap-3 rounded-lg p-2 hover:bg-giri-light">
                  <div class="w-9 h-9 rounded-full bg-pink-100 text-giri-deep grid place-items-center font-bold text-sm overflow-hidden">
                    <img v-if="user.avatar" :src="user.avatar" :alt="user.username" class="w-full h-full object-cover" />
                    <span v-else>{{ user.username?.charAt(0).toUpperCase() }}</span>
                  </div>
                  <span class="font-semibold text-sm">{{ user.username }}</span>
                </RouterLink>
              </div>
            </div>
            <div class="giri-card p-6">
              <h2 class="font-bold text-lg mb-4">关注（{{ following.length }}）</h2>
              <div v-if="!following.length" class="text-center py-10 text-sm text-giri-subtle">还没有关注任何人</div>
              <div v-else class="space-y-3">
                <RouterLink v-for="user in following" :key="user.id" :to="`/user/${user.id}`"
                  class="flex items-center gap-3 rounded-lg p-2 hover:bg-giri-light">
                  <div class="w-9 h-9 rounded-full bg-pink-100 text-giri-deep grid place-items-center font-bold text-sm overflow-hidden">
                    <img v-if="user.avatar" :src="user.avatar" :alt="user.username" class="w-full h-full object-cover" />
                    <span v-else>{{ user.username?.charAt(0).toUpperCase() }}</span>
                  </div>
                  <span class="font-semibold text-sm">{{ user.username }}</span>
                </RouterLink>
              </div>
            </div>
          </div>

          <div v-else-if="active === 'settings'" class="giri-card p-6 max-w-3xl">
            <h2 class="font-bold text-lg mb-4">创作设置</h2>
            <div class="space-y-4">
              <div>
                <label class="block text-xs text-giri-gray mb-1">个人简介</label>
                <el-input v-model="settings.bio" type="textarea" :rows="3" maxlength="300" show-word-limit />
              </div>
              <div>
                <label class="block text-xs text-giri-gray mb-1">空间横幅地址</label>
                <el-input v-model="settings.banner" placeholder="留空使用默认横幅" />
              </div>
              <div class="flex flex-wrap gap-3">
                <button type="button" class="giri-btn-primary" @click="saveSettings">保存设置</button>
                <button type="button" class="giri-btn-ghost" @click="router.push(`/user/${store.user?.id}`)">前往个人空间编辑</button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>
