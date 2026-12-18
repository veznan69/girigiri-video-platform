<script setup>
import { computed } from 'vue'
import { Calendar, Eye, MessageCircle, Pencil, Settings, ThumbsUp, UserCheck, UserPlus, Users, Video } from 'lucide-vue-next'

const props = defineProps({
  profile: { type: Object, default: null },
  stats: { type: Object, default: () => ({}) },
  isOwner: { type: Boolean, default: false },
  isFollowing: { type: Boolean, default: false }
})

const emit = defineEmits(['follow', 'settings', 'edit'])

const bannerStyle = computed(() => {
  const banner = (props.profile?.banner || '').trim()
  if (!banner) {
    return { backgroundImage: 'linear-gradient(135deg, #FB7299 0%, #00AEEC 100%)' }
  }
  if (banner.startsWith('linear-gradient') || banner.startsWith('radial-gradient') || banner.startsWith('#')) {
    return { backgroundImage: banner }
  }
  return {
    backgroundImage: `url("${banner.replace(/"/g, '')}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }
})

const statItems = computed(() => [
  { label: '投稿', value: props.stats?.videos || 0, icon: Video },
  { label: '播放', value: props.stats?.views || 0, icon: Eye },
  { label: '获赞', value: props.stats?.likes || 0, icon: ThumbsUp },
  { label: '评论', value: props.stats?.comments || 0, icon: MessageCircle },
  { label: '粉丝', value: props.stats?.followers || 0, icon: Users },
  { label: '关注', value: props.stats?.following || 0, icon: UserCheck }
])

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}

function formatDate(value) {
  if (!value) return ''
  return String(value).slice(0, 10).replace(/-/g, '.')
}
</script>

<template>
  <section v-if="profile" class="giri-card overflow-hidden">
    <div class="relative min-h-[16rem] md:min-h-[19rem]" :style="bannerStyle">
      <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10"></div>

      <div class="absolute inset-x-0 bottom-0 p-5 md:p-8 text-white">
        <div class="flex flex-col md:flex-row md:items-end gap-4">
          <div class="shrink-0">
            <img v-if="profile.avatar" :src="profile.avatar" :alt="profile.username"
              class="w-24 h-24 rounded-full object-cover border-4 border-white shadow-card bg-giri-light" />
            <div v-else class="w-24 h-24 rounded-full bg-gradient-to-br from-giri-pink to-giri-blue text-white grid place-items-center text-3xl font-black border-4 border-white shadow-card">
              {{ profile.username?.charAt(0).toUpperCase() }}
            </div>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-2xl md:text-3xl font-black truncate drop-shadow">{{ profile.username }}</h1>
              <span v-if="profile.role === 'admin'" class="rounded-full bg-white/20 px-2 py-0.5 text-xs">管理员</span>
              <span class="rounded-full bg-sky-400/30 px-2 py-0.5 text-xs">UP主</span>
            </div>
            <p class="mt-2 text-sm text-white/85 max-w-3xl">
              {{ profile.bio || '这个人很神秘，还没有填写个人简介。' }}
            </p>
            <p class="mt-1.5 text-xs text-white/65 flex items-center gap-1">
              <Calendar :size="13" />注册于 {{ formatDate(profile.created_at) }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <template v-if="isOwner">
              <button type="button" class="rounded-lg border border-white/40 bg-white/15 px-3 py-2 text-sm text-white hover:bg-white/25 transition" @click="emit('edit')">
                <Pencil :size="15" />编辑资料
              </button>
              <button type="button" class="rounded-lg border border-white/40 bg-white/15 px-3 py-2 text-sm text-white hover:bg-white/25 transition" @click="emit('settings')">
                <Settings :size="15" />空间设置
              </button>
            </template>
            <button v-else type="button" class="rounded-lg px-4 py-2 text-sm font-semibold transition"
              :class="isFollowing ? 'bg-white/20 text-white border border-white/40 hover:bg-white/30' : 'bg-giri-pink text-white hover:bg-giri-deep'"
              @click="emit('follow')">
              <UserCheck v-if="isFollowing" :size="15" />
              <UserPlus v-else :size="15" />
              {{ isFollowing ? '已关注' : '关注' }}
            </button>
          </div>
        </div>

        <div class="mt-5 grid grid-cols-3 sm:grid-cols-6 gap-y-3 border-t border-white/25 pt-4">
          <div v-for="item in statItems" :key="item.label" class="flex flex-col items-center gap-0.5">
            <component :is="item.icon" :size="16" class="text-white/75" />
            <span class="text-xs text-white/75">{{ item.label }}</span>
            <span class="text-sm font-bold tabular-nums">{{ formatCount(item.value) }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
