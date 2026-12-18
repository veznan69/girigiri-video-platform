<script setup>
import moment from 'moment'
import { Eye, MessageCircle } from 'lucide-vue-next'
import { onCoverError, resolveCover } from '../utils/cover'

const props = defineProps({
  video: { type: Object, required: true },
  fill: { type: Boolean, default: false }
})

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}

function formatDate(value) {
  return value ? moment(value).fromNow() : ''
}
</script>

<template>
  <RouterLink :to="`/video/${props.video.id}`" class="giri-video-card group flex flex-col h-full">
    <div class="relative overflow-hidden bg-giri-dark" :class="props.fill ? 'flex-1 min-h-0' : 'aspect-video'">
      <img :src="resolveCover(props.video.cover)" :alt="props.video.title" @error="onCoverError"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
      <div class="absolute inset-x-0 bottom-0 flex items-end justify-between px-3 pb-2 text-white text-xs">
        <div class="flex items-center gap-3">
          <span class="flex items-center gap-1"><Eye :size="13" />{{ formatCount(props.video.views) }}</span>
          <span class="flex items-center gap-1"><MessageCircle :size="13" />{{ formatCount(props.video.danmaku_count) }}</span>
        </div>
        <span class="px-1.5 py-0.5 rounded bg-black/70 text-[11px]">{{ props.video.duration || '--:--' }}</span>
      </div>
    </div>
    <div class="px-2 py-1.5">
      <h3 class="font-semibold text-[13px] leading-[18px] truncate group-hover:text-giri-pink transition">{{ props.video.title }}</h3>
      <p class="mt-0.5 text-[11px] text-giri-subtle truncate">{{ props.video.uploader || 'girigiri UP主' }} · {{ formatDate(props.video.created_at) }}</p>
    </div>
  </RouterLink>
</template>
