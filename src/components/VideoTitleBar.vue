<script setup>
import moment from 'moment'
import { ChevronDown, Eye, MessageCircle } from 'lucide-vue-next'

const props = defineProps({
  video: { type: Object, required: true }
})

function formatCount(value) {
  const n = Number(value) || 0
  return n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n)
}
</script>

<template>
  <div class="mb-3">
    <h1 class="flex items-start gap-2 text-xl font-bold leading-7">
      <span class="line-clamp-2">{{ props.video.title }}</span>
      <ChevronDown :size="18" class="mt-1 shrink-0 text-giri-subtle" />
    </h1>
    <div class="flex flex-wrap items-center gap-4 mt-2 text-sm text-giri-subtle">
      <span v-if="props.video.category_name" class="giri-tag">{{ props.video.category_name }}</span>
      <span class="flex items-center gap-1"><Eye :size="14" />{{ formatCount(props.video.views) }}</span>
      <span class="flex items-center gap-1"><MessageCircle :size="14" />{{ formatCount(props.video.danmaku_count) }}</span>
      <span>{{ props.video.created_at ? moment(props.video.created_at).format('YYYY-MM-DD HH:mm') : '' }}</span>
    </div>
  </div>
</template>
