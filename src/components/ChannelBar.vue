<script setup>
import { Clock3, Flame, BookOpen, Clapperboard, Newspaper } from 'lucide-vue-next'
import PlaceholderAction from './PlaceholderAction.vue'

defineProps({
  categories: { type: Array, default: () => [] },
  activeCategory: { type: String, default: '' },
  activeSort: { type: String, default: 'latest' }
})

const emit = defineEmits(['choose-category', 'choose-sort'])

const smallEntries = [
  { label: '专栏', icon: BookOpen },
  { label: '活动', icon: Clapperboard },
  { label: '社区', icon: Newspaper }
]
</script>

<template>
  <div class="bg-white border border-giri-border rounded-lg px-4 py-3">
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
      <div class="flex gap-3 shrink-0">
        <button type="button" class="giri-icon-entry" :class="activeSort === 'latest' ? 'text-giri-pink' : ''" @click="emit('choose-sort', 'latest')">
          <span class="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white grid place-items-center shadow-card"><Clock3 :size="19" /></span>
          <span class="font-semibold">最新</span>
        </button>
        <button type="button" class="giri-icon-entry" :class="activeSort === 'views' ? 'text-giri-pink' : ''" @click="emit('choose-sort', 'views')">
          <span class="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 to-red-500 text-white grid place-items-center shadow-card"><Flame :size="19" /></span>
          <span class="font-semibold">热门</span>
        </button>
      </div>

      <div class="flex-1 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2 min-w-[260px]">
        <button type="button" class="giri-channel-pill" :class="{ 'is-active': !activeCategory }" @click="emit('choose-category', '')">全部</button>
        <button v-for="item in categories" :key="item.id" type="button" class="giri-channel-pill" :class="{ 'is-active': activeCategory === item.name }" @click="emit('choose-category', item.name)">
          {{ item.name }}
        </button>
      </div>

      <div class="hidden xl:flex gap-4 shrink-0">
        <PlaceholderAction v-for="item in smallEntries" :key="item.label" :label="item.label" :icon="item.icon" />
      </div>
    </div>
  </div>
</template>
