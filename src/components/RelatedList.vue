<script setup>
import { Eye, MessageCircle } from 'lucide-vue-next'
import { onCoverError, resolveCover } from '../utils/cover'

const props = defineProps({
  items: { type: Array, default: () => [] },
  autoplay: { type: Boolean, default: false },
  pendingNext: { type: Object, default: null },
  countdown: { type: Number, default: 0 }
})
const emit = defineEmits(['select', 'toggle-autoplay', 'cancel-next'])

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}
</script>

<template>
  <div class="bg-white border border-giri-border rounded-lg p-4">
    <div class="flex items-center justify-between mb-3">
      <h3 class="font-bold text-sm">接下来播放</h3>
      <label class="flex items-center gap-2 text-xs text-giri-subtle cursor-pointer">
        自动连播
        <el-switch :model-value="autoplay" size="small" @update:model-value="emit('toggle-autoplay', $event)" />
      </label>
    </div>
    <div v-if="pendingNext" class="mb-3 rounded-lg border border-giri-pink/40 bg-pink-50 p-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="text-xs font-semibold text-giri-deep">{{ countdown }} 秒后自动播放</p>
          <p class="mt-1 truncate text-xs text-giri-gray">{{ pendingNext.title || '下一个视频' }}</p>
        </div>
        <button type="button" class="shrink-0 rounded-md border border-giri-pink/40 px-2 py-1 text-xs text-giri-pink hover:bg-white"
          @click="emit('cancel-next')">取消</button>
      </div>
    </div>
    <div v-if="!items.length" class="text-center py-8 text-xs text-giri-subtle">暂无相关推荐</div>
    <div v-else class="space-y-3">
      <button v-for="item in items" :key="item.id" type="button" class="w-full flex gap-3 text-left group" @click="emit('select', item.id)">
        <span class="relative w-[120px] shrink-0 aspect-video rounded-md overflow-hidden bg-giri-dark">
          <img :src="resolveCover(item.cover)" :alt="item.title" @error="onCoverError" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <span class="absolute bottom-1 right-1 px-1 rounded bg-black/70 text-white text-[10px]">{{ item.duration || '--:--' }}</span>
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-semibold leading-5 line-clamp-2 group-hover:text-giri-pink transition">{{ item.title }}</span>
          <span class="block text-xs text-giri-subtle mt-1 truncate">{{ item.uploader || 'girigiri UP主' }}</span>
          <span class="flex items-center gap-3 text-xs text-giri-subtle mt-1">
            <span class="flex items-center gap-1"><Eye :size="12" />{{ formatCount(item.views) }}</span>
            <span class="flex items-center gap-1"><MessageCircle :size="12" />{{ formatCount(item.danmaku_count) }}</span>
          </span>
        </span>
      </button>
    </div>
  </div>
</template>
