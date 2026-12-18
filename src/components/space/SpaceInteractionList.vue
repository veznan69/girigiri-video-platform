<script setup>
import moment from 'moment'
import { Heart, Coins, Star, Share2 } from 'lucide-vue-next'
import { onCoverError, resolveCover } from '../../utils/cover'

defineProps({
  items: { type: Array, default: () => [] },
  limit: { type: Number, default: 6 }
})

const typeMap = {
  like: { label: '点赞了', icon: Heart },
  coin: { label: '投币了', icon: Coins },
  favorite: { label: '收藏了', icon: Star },
  share: { label: '分享了', icon: Share2 }
}

function formatTime(value) {
  return value ? moment(value).fromNow() : ''
}
</script>

<template>
  <section class="giri-card p-5">
    <h2 class="text-base font-bold mb-4">我互动过的视频</h2>
    <div v-if="!items.length" class="text-center py-8 text-sm text-giri-subtle">还没有互动过视频</div>
    <div v-else class="space-y-3">
      <div v-for="(item, index) in items.slice(0, limit)" :key="`${item.id}-${index}`"
        class="flex items-center gap-3 rounded-lg bg-giri-light p-2.5">
        <RouterLink :to="`/video/${item.video_id}`" class="w-24 h-14 shrink-0 overflow-hidden rounded-md bg-giri-dark">
          <img :src="resolveCover(item.video_cover)" :alt="item.video_title" @error="onCoverError"
            class="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
        </RouterLink>
        <div class="min-w-0 flex-1">
          <RouterLink :to="`/video/${item.video_id}`" class="block truncate text-sm font-semibold hover:text-giri-pink">
            {{ item.video_title || '查看视频' }}
          </RouterLink>
          <p class="mt-1 flex items-center gap-1 text-xs text-giri-subtle">
            <component :is="typeMap[item.type]?.icon || Heart" :size="12" class="text-giri-pink" />
            {{ typeMap[item.type]?.label || '互动了' }} · {{ formatTime(item.created_at) }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
