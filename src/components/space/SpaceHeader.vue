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
    <div class="h-36 md:h-48" :style="bannerStyle"></div>
    <div class="px-5 md:px-8 pb-5">
      <div class="flex flex-col md:flex-row md:items-end gap-4 -mt-12">
        <div class="shrink-0">
          <img v-if="profile.avatar" :src="profile.avatar" :alt="profile.username"
            class="w-24 h-24 rounded-full object-cover border-4 border-white shadow-card bg-giri-light" />
          <div v-else class="w-24 h-24 rounded-full bg-gradient-to-br from-giri-pink to-giri-blue text-white grid place-items-center text-3xl font-black border-4 border-white shadow-card">
            {{ profile.username?.charAt(0).toUpperCase() }}
          </div>
        </div>

        <div class="flex-1 min-w-0 pt-2 md:pt-14">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-2xl md:text-3xl font-black truncate">{{ profile.username }}</h1>
            <span v-if="profile.role === 'admin'" class="giri-tag">管理员</span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-600">UP主</span>
          </div>
          <p class="mt-2 text-sm text-giri-gray max-w-3xl">
            {{ profile.bio || '这个人很神秘，还没有填写个人简介。' }}
          </p>
          <p class="mt-1.5 text-xs text-giri-subtle flex items-center gap-1">
            <Calendar :size="13" />注册于 {{ formatDate(profile.created_at) }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2 pt-2 md:pt-0">
          <template v-if="isOwner">
            <button type="button" class="giri-btn-ghost !py-2 !text-sm" @click="emit('edit')">
              <Pencil :size="15" />编辑资料
            </button>
            <button type="button" class="giri-btn-ghost !py-2 !text-sm" @click="emit('settings')">
              <Settings :size="15" />空间设置
            </button>
          </template>
          <button v-else type="button" class="giri-btn-primary !py-2 !text-sm"
            :class="isFollowing ? '!bg-giri-light !text-giri-gray !shadow-none' : ''"
            @click="emit('follow')">
            <UserCheck v-if="isFollowing" :size="15" />
            <UserPlus v-else :size="15" />
            {{ isFollowing ? '已关注' : '关注' }}
          </button>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-3 sm:grid-cols-6 gap-y-3 border-t border-giri-border pt-4">
        <div v-for="item in statItems" :key="item.label" class="flex flex-col items-center gap-1">
          <component :is="item.icon" :size="16" class="text-giri-pink" />
          <span class="text-sm font-bold">{{ formatCount(item.value) }}</span>
          <span class="text-xs text-giri-subtle">{{ item.label }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
