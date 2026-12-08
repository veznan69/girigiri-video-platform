<script setup>
import { Eye, MessageCircle, PlayCircle } from 'lucide-vue-next'

const props = defineProps({
  video: { type: Object, required: true }
})

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}
</script>

<template>
  <RouterLink :to="`/video/${props.video.id}`"
    class="giri-card group block overflow-hidden hover:-translate-y-1.5 hover:shadow-float transition-all duration-200">
    <div class="relative aspect-video overflow-hidden bg-giri-dark">
      <img :src="props.video.cover" :alt="props.video.title"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      <div class="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-center justify-center">
        <PlayCircle :size="48" class="text-white opacity-0 group-hover:opacity-100 transition" />
      </div>
      <span v-if="props.video.category_name" class="absolute left-2 top-2 giri-tag !bg-white/90 !text-giri-deep">
        {{ props.video.category_name }}
      </span>
      <div class="absolute inset-x-0 bottom-0 flex items-center gap-3 px-3 py-2 text-white text-xs bg-gradient-to-t from-black/70 to-transparent">
        <span class="flex items-center gap-1"><Eye :size="14" />{{ formatCount(props.video.views) }}</span>
        <span class="flex items-center gap-1"><MessageCircle :size="14" />{{ formatCount(props.video.danmaku_count) }}</span>
      </div>
    </div>
    <div class="p-4">
      <h3 class="font-bold line-clamp-2 leading-6 group-hover:text-giri-pink transition">{{ props.video.title }}</h3>
      <p class="giri-muted mt-2 truncate">{{ props.video.uploader || 'girigiri UP主' }}</p>
    </div>
  </RouterLink>
</template>
