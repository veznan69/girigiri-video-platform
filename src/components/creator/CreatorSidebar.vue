<script setup>
import {
  LayoutDashboard, UploadCloud, Video, BarChart3,
  Heart, Users, Settings
} from 'lucide-vue-next'

const props = defineProps({
  active: { type: String, default: 'overview' }
})

const items = [
  { key: 'overview', label: '创作中心首页', icon: LayoutDashboard, to: '/upload' },
  { key: 'submit', label: '视频投稿', icon: UploadCloud, to: '/upload/submit' },
  { key: 'works', label: '作品管理', icon: Video, to: '/upload?tab=works' },
  { key: 'data', label: '数据中心', icon: BarChart3, to: '/upload?tab=data' },
  { key: 'interactions', label: '互动管理', icon: Heart, to: '/upload?tab=interactions' },
  { key: 'fans', label: '粉丝管理', icon: Users, to: '/upload?tab=fans' },
  { key: 'settings', label: '创作设置', icon: Settings, to: '/upload?tab=settings' }
]
</script>

<template>
  <aside class="giri-card p-3 h-fit md:sticky md:top-20">
    <div class="px-3 py-2 mb-2">
      <p class="font-black text-lg">创作中心</p>
      <p class="text-xs text-giri-subtle mt-0.5">管理投稿与创作数据</p>
    </div>
    <nav class="flex md:flex-col gap-1 overflow-x-auto">
      <RouterLink v-for="item in items" :key="item.key" :to="item.to"
        class="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition md:shrink"
        :class="active === item.key
          ? 'bg-pink-50 text-giri-pink font-semibold'
          : 'text-giri-gray hover:bg-giri-light hover:text-giri-pink'">
        <component :is="item.icon" :size="16" />
        {{ item.label }}
      </RouterLink>
    </nav>
  </aside>
</template>
