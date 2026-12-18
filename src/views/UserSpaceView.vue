<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import moment from 'moment'
import {
  Activity, BookOpen, Calendar, ChevronRight, Eye, FolderOpen, Heart, Home,
  MessageCircle, Settings, Sparkles, ThumbsUp, UserCheck, UserPlus, Users, Video
} from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'
import SpaceHeader from '../components/space/SpaceHeader.vue'
import SpaceModuleSettings from '../components/space/SpaceModuleSettings.vue'
import SpaceVideoSection from '../components/space/SpaceVideoSection.vue'
import SpaceDynamicList from '../components/space/SpaceDynamicList.vue'
import SpaceInteractionList from '../components/space/SpaceInteractionList.vue'
import SpaceCollectionList from '../components/space/SpaceCollectionList.vue'
import SpaceUserList from '../components/space/SpaceUserList.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const DEFAULT_MODULES = {
  profile: true,
  stats: true,
  videos: true,
  dynamics: true,
  collections: true,
  favorites: true,
  comments: true,
  interactions: true
}

const modules = ref({ ...DEFAULT_MODULES })
const settingsVisible = ref(false)
const editVisible = ref(false)
const editForm = ref({ bio: '', banner: '' })
const profile = ref(null)
const stats = ref({})
const isFollowing = ref(false)
const loading = ref(true)
const activeTab = ref('home')
const favorites = ref([])
const followers = ref([])
const following = ref([])
const myInteractions = ref([])
const peopleView = ref(null)
const videoFilter = ref('all')
const videoSort = ref('newest')

const bannerPresets = [
  'linear-gradient(135deg, #FB7299 0%, #00AEEC 100%)',
  'linear-gradient(135deg, #667EEA 0%, #764BA2 100%)',
  'linear-gradient(135deg, #FF9A9E 0%, #FECFEF 100%)',
  '/banners/banner-sunrise.svg',
  '/banners/banner-night.svg',
  '/banners/banner-aurora.svg'
]

const userId = computed(() => Number(route.params.id) || route.params.id)
const isOwner = computed(() => Boolean(userStore.user) && Number(userStore.user.id) === Number(userId.value))
const settingsKey = computed(() => `giri-space-settings-${userId.value}`)

const tabs = computed(() => [
  { key: 'home', label: '主页', icon: Home, visible: true },
  { key: 'dynamics', label: '动态', icon: Activity, visible: modules.value.dynamics },
  { key: 'videos', label: '投稿', icon: Video, visible: modules.value.videos },
  { key: 'collections', label: '合集和系列', icon: FolderOpen, visible: modules.value.collections },
  { key: 'favorites', label: '收藏', icon: Heart, visible: modules.value.favorites }
].filter((tab) => tab.visible))

const videos = computed(() => profile.value?.videos || [])
const categories = computed(() => [...new Set(videos.value.map((video) => video.category_name).filter(Boolean))])
const hasVisibleHomeModule = computed(() => Object.values(modules.value).some(Boolean))

const filteredVideos = computed(() => {
  let list = [...videos.value]
  if (videoFilter.value !== 'all') {
    list = list.filter((video) => video.category_name === videoFilter.value)
  }
  if (videoSort.value === 'views') {
    list.sort((a, b) => Number(b.views) - Number(a.views))
  } else if (videoSort.value === 'oldest') {
    list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  } else {
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }
  return list
})

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}

function formatTime(value) {
  return value ? moment(value).format('YYYY-MM-DD HH:mm') : ''
}

function loadSettings() {
  if (!isOwner.value) {
    modules.value = { ...DEFAULT_MODULES }
    return
  }
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey.value) || '{}')
    modules.value = { ...DEFAULT_MODULES, ...saved }
  } catch {
    modules.value = { ...DEFAULT_MODULES }
  }
}

async function loadProfile() {
  loading.value = true
  try {
    const data = await api.users.profile(userId.value)
    profile.value = data
    stats.value = data?.stats || {}
    isFollowing.value = Boolean(data?.isFollowing)
  } catch {
    profile.value = null
  } finally {
    loading.value = false
  }
}

async function loadAux() {
  const [favoriteResult, followerResult, followingResult, interactionResult] = await Promise.allSettled([
    api.collections.favorites(userId.value),
    api.users.followers(userId.value),
    api.users.following(userId.value),
    api.users.interactions(userId.value)
  ])
  favorites.value = favoriteResult.status === 'fulfilled' ? (favoriteResult.value?.list || []) : []
  followers.value = followerResult.status === 'fulfilled' ? (followerResult.value?.list || []) : []
  following.value = followingResult.status === 'fulfilled' ? (followingResult.value?.list || []) : []
  myInteractions.value = interactionResult.status === 'fulfilled' ? (interactionResult.value?.list || []) : []
}

async function loadAll() {
  activeTab.value = 'home'
  peopleView.value = null
  videoFilter.value = 'all'
  loadSettings()
  await Promise.all([loadProfile(), loadAux()])
}

async function toggleFollow() {
  if (!userStore.isLogin) {
    router.push({ name: 'auth', query: { redirect: route.fullPath } })
    return
  }
  try {
    if (isFollowing.value) {
      await api.users.unfollow(userId.value)
    } else {
      await api.users.follow(userId.value)
    }
    isFollowing.value = !isFollowing.value
    stats.value = {
      ...stats.value,
      followers: Math.max(0, Number(stats.value.followers || 0) + (isFollowing.value ? 1 : -1))
    }
    ElMessage.success(isFollowing.value ? '关注成功' : '已取消关注')
  } catch {
    // 请求拦截器已统一提示错误
  }
}

function openEdit() {
  editForm.value = {
    bio: profile.value?.user?.bio || '',
    banner: profile.value?.user?.banner || ''
  }
  editVisible.value = true
}

async function saveProfile() {
  try {
    const data = await api.users.update(userId.value, {
      bio: editForm.value.bio.trim(),
      banner: editForm.value.banner.trim()
    })
    if (profile.value) profile.value.user = { ...profile.value.user, ...data }
    if (userStore.user && Number(userStore.user.id) === Number(userId.value)) {
      userStore.user = { ...userStore.user, ...data }
    }
    editVisible.value = false
    ElMessage.success('空间资料已更新')
  } catch {
    // 请求拦截器已统一提示错误
  }
}

async function uploadBanner(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const formData = new FormData()
  formData.append('banner', file)
  try {
    const data = await api.upload.banner(formData)
    editForm.value.banner = data?.url || ''
    ElMessage.success('横幅图片已上传，保存后生效')
  } catch {
    // 拦截器已统一提示
  } finally {
    event.target.value = ''
  }
}

function presetStyle(preset) {
  if (preset.startsWith('linear-gradient') || preset.startsWith('radial-gradient') || preset.startsWith('#')) {
    return { backgroundImage: preset }
  }
  return { backgroundImage: `url(${preset})`, backgroundSize: 'cover', backgroundPosition: 'center' }
}

function goTab(key) {
  activeTab.value = key
}

watch(() => route.params.id, loadAll, { immediate: true })
watch(modules, (value) => {
  if (isOwner.value) localStorage.setItem(settingsKey.value, JSON.stringify(value))
}, { deep: true })
watch(tabs, (list) => {
  if (!list.some((tab) => tab.key === activeTab.value)) activeTab.value = 'home'
})
</script>

<template>
  <section class="giri-container py-6">
    <div v-if="loading" class="space-y-4">
      <div class="h-48 giri-skeleton rounded-card"></div>
      <div class="h-16 giri-skeleton rounded-card"></div>
      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4">
        <div class="h-64 giri-skeleton rounded-card"></div>
        <div class="h-64 giri-skeleton rounded-card"></div>
      </div>
    </div>

    <template v-else-if="profile">
      <SpaceHeader :profile="profile.user" :stats="stats" :is-owner="isOwner" :is-following="isFollowing"
        @follow="toggleFollow" @settings="settingsVisible = true" @edit="openEdit" />

      <nav class="giri-card mt-4 px-3 py-1 flex items-center gap-1 overflow-x-auto">
        <button v-for="tab in tabs" :key="tab.key" type="button"
          class="relative flex items-center gap-2 px-4 py-3 text-sm whitespace-nowrap transition"
          :class="activeTab === tab.key ? 'text-giri-pink font-semibold' : 'text-giri-gray hover:text-giri-pink'"
          @click="goTab(tab.key)">
          <component :is="tab.icon" :size="16" />
          {{ tab.label }}
          <span v-if="activeTab === tab.key" class="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-giri-pink"></span>
        </button>
        <button v-if="isOwner" type="button" class="ml-auto hidden sm:flex items-center gap-1 text-xs text-giri-subtle hover:text-giri-pink px-3"
          @click="settingsVisible = true">
          <Settings :size="14" />管理空间
        </button>
      </nav>

      <div class="mt-4">
        <div v-if="activeTab === 'home'" class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
          <div class="space-y-4 min-w-0">
            <section v-if="modules.profile" class="giri-card p-5">
              <h2 class="text-lg font-bold flex items-center gap-2 mb-4">
                <Sparkles :size="18" class="text-giri-pink" />个人资料
              </h2>
              <div class="grid sm:grid-cols-2 gap-4 text-sm">
                <div class="flex items-start gap-2">
                  <MessageCircle :size="16" class="text-giri-subtle mt-0.5" />
                  <div>
                    <p class="text-xs text-giri-subtle">个性签名</p>
                    <p class="mt-1 leading-6">{{ profile.user.bio || '还没有填写个性签名' }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2">
                  <Calendar :size="16" class="text-giri-subtle mt-0.5" />
                  <div>
                    <p class="text-xs text-giri-subtle">注册时间</p>
                    <p class="mt-1">{{ formatTime(profile.user.created_at) }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2">
                  <UserCheck :size="16" class="text-giri-subtle mt-0.5" />
                  <div>
                    <p class="text-xs text-giri-subtle">账号身份</p>
                    <p class="mt-1">{{ profile.user.role === 'admin' ? '管理员 / UP主' : '普通用户 / UP主' }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-2">
                  <Eye :size="16" class="text-giri-subtle mt-0.5" />
                  <div>
                    <p class="text-xs text-giri-subtle">累计播放</p>
                    <p class="mt-1">{{ formatCount(stats.views) }}</p>
                  </div>
                </div>
              </div>
            </section>

            <SpaceVideoSection v-if="modules.videos" :videos="videos" :limit="4" show-more
              @view-all="goTab('videos')" />

            <div class="grid md:grid-cols-2 gap-4 items-start">
              <div class="space-y-4 min-w-0">
                <SpaceDynamicList v-if="modules.dynamics" :user-id="userId" :is-owner="isOwner"
                  :limit="3" :videos="videos" title="最近动态" @view-all="goTab('dynamics')" />

                <section v-if="modules.comments" class="giri-card p-5">
                  <h2 class="text-lg font-bold flex items-center gap-2 mb-4">
                    <MessageCircle :size="18" class="text-giri-pink" />最近评论
                    <span class="text-xs font-normal text-giri-subtle">{{ profile.comments.length }}</span>
                  </h2>
                  <div v-if="!profile.comments.length" class="text-center py-10 text-sm text-giri-subtle">还没有发表评论</div>
                  <div v-else class="space-y-3">
                    <div v-for="comment in profile.comments.slice(0, 5)" :key="comment.id"
                      class="rounded-lg bg-giri-light p-3">
                      <p class="text-sm leading-6">{{ comment.content }}</p>
                      <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-giri-subtle">
                        <RouterLink :to="`/video/${comment.video_id}`" class="text-giri-pink hover:underline">
                          {{ comment.video_title || '查看视频' }}
                        </RouterLink>
                        <span>{{ formatTime(comment.created_at) }}</span>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <SpaceInteractionList v-if="modules.interactions" :items="myInteractions" :limit="6" />
            </div>
          </div>

          <aside class="space-y-4 min-w-0">
            <section v-if="modules.stats" class="giri-card p-5">
              <h2 class="text-base font-bold mb-4">数据概览</h2>
              <div class="grid grid-cols-2 gap-3">
                <button type="button" class="rounded-lg bg-giri-light p-3 text-left hover:bg-pink-50 transition"
                  @click="peopleView = peopleView === 'followers' ? null : 'followers'">
                  <p class="text-xs text-giri-subtle">粉丝</p>
                  <p class="text-xl font-black mt-1">{{ formatCount(stats.followers) }}</p>
                </button>
                <button type="button" class="rounded-lg bg-giri-light p-3 text-left hover:bg-pink-50 transition"
                  @click="peopleView = peopleView === 'following' ? null : 'following'">
                  <p class="text-xs text-giri-subtle">关注</p>
                  <p class="text-xl font-black mt-1">{{ formatCount(stats.following) }}</p>
                </button>
                <div class="rounded-lg bg-giri-light p-3">
                  <p class="text-xs text-giri-subtle">获赞</p>
                  <p class="text-xl font-black mt-1">{{ formatCount(stats.likes) }}</p>
                </div>
                <div class="rounded-lg bg-giri-light p-3">
                  <p class="text-xs text-giri-subtle">评论</p>
                  <p class="text-xl font-black mt-1">{{ formatCount(stats.comments) }}</p>
                </div>
              </div>
              <p class="mt-3 text-[11px] text-giri-subtle">点击粉丝或关注可查看真实用户列表</p>
            </section>

            <SpaceUserList v-if="modules.stats && peopleView === 'followers'" :users="followers"
              title="粉丝列表" empty-text="暂时还没有粉丝" />
            <SpaceUserList v-if="modules.stats && peopleView === 'following'" :users="following"
              title="关注列表" empty-text="暂时没有关注任何人" />

            <SpaceCollectionList v-if="modules.collections" :user-id="userId" :is-owner="isOwner"
              :limit="3" :videos="videos" @view-all="goTab('collections')" />

            <SpaceVideoSection v-if="modules.favorites" :videos="favorites" :limit="4" title="收藏视频"
              show-more empty-text="还没有收藏视频" @view-all="goTab('favorites')" />

          </aside>

          <div v-if="!hasVisibleHomeModule" class="giri-card p-10 text-center text-sm text-giri-subtle lg:col-span-2">
            主页模块已全部隐藏。<button v-if="isOwner" type="button" class="text-giri-pink hover:underline" @click="settingsVisible = true">重新设置</button>
          </div>
        </div>

        <div v-else-if="activeTab === 'dynamics'" class="space-y-4">
          <SpaceDynamicList :user-id="userId" :is-owner="isOwner" :videos="videos" title="全部动态" show-all />
        </div>

        <div v-else-if="activeTab === 'videos'" class="giri-card p-4 md:p-5">
          <div class="flex flex-wrap items-center gap-2 mb-4">
            <button v-for="category in ['all', ...categories]" :key="category" type="button"
              class="giri-channel-pill" :class="{ 'is-active': videoFilter === category }"
              @click="videoFilter = category">
              {{ category === 'all' ? '全部投稿' : category }}
            </button>
            <select v-model="videoSort" class="ml-auto rounded-lg border border-giri-border px-3 py-2 text-xs bg-white">
              <option value="newest">最新发布</option>
              <option value="views">播放最多</option>
              <option value="oldest">最早发布</option>
            </select>
          </div>
          <SpaceVideoSection :videos="filteredVideos" :title="`投稿视频（${filteredVideos.length}）`"
            empty-text="该分区还没有投稿视频" />
        </div>

        <div v-else-if="activeTab === 'collections'" class="space-y-4">
          <SpaceCollectionList :user-id="userId" :is-owner="isOwner" :videos="videos" title="全部合集和系列" />
        </div>

        <div v-else-if="activeTab === 'favorites'" class="space-y-4">
          <SpaceVideoSection :videos="favorites" title="收藏的视频" empty-text="还没有收藏视频" />
        </div>
      </div>
    </template>

    <div v-else class="giri-card text-center py-24 text-giri-subtle">
      <Video :size="32" class="mx-auto mb-3 text-giri-pink" />用户不存在或已被删除
      <div class="mt-4">
        <RouterLink to="/" class="giri-btn-ghost">返回首页</RouterLink>
      </div>
    </div>

    <SpaceModuleSettings :visible="settingsVisible" :model-value="modules"
      @update:visible="settingsVisible = $event" @update:model-value="modules = $event" />

    <el-dialog v-model="editVisible" title="编辑空间资料" width="520px">
      <div class="space-y-4">
        <div>
          <label class="block text-xs text-giri-gray mb-1">个性签名</label>
          <el-input v-model="editForm.bio" type="textarea" :rows="3" maxlength="300" show-word-limit
            placeholder="介绍一下自己吧" />
        </div>
        <div>
          <label class="block text-xs text-giri-gray mb-1">空间横幅（上传图片或选择默认图）</label>
          <el-input v-model="editForm.banner" placeholder="留空使用默认渐变横幅" />
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <label class="cursor-pointer rounded-md border border-giri-border px-3 py-1.5 text-xs text-giri-gray hover:border-giri-pink hover:text-giri-pink">
              上传图片
              <input type="file" accept="image/*" class="hidden" @change="uploadBanner" />
            </label>
            <button v-for="preset in bannerPresets" :key="preset" type="button"
              class="h-7 w-16 rounded border transition"
              :class="editForm.banner === preset ? 'border-giri-pink ring-2 ring-giri-pink/30' : 'border-giri-border hover:ring-2 hover:ring-giri-pink'"
              :style="presetStyle(preset)" @click="editForm.banner = preset"></button>
          </div>
          <p class="mt-1.5 text-[11px] text-giri-subtle">上传后立即预览地址，点击“保存”才会写入空间资料。</p>
        </div>
      </div>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="saveProfile">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
