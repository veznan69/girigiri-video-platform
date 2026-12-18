<script setup>
import { computed } from 'vue'
import { ChevronRight, Video } from 'lucide-vue-next'
import VideoCard from '../VideoCard.vue'

const props = defineProps({
  videos: { type: Array, default: () => [] },
  title: { type: String, default: '投稿视频' },
  limit: { type: Number, default: 0 },
  showMore: { type: Boolean, default: false },
  emptyText: { type: String, default: '还没有投稿视频' }
})

const emit = defineEmits(['view-all'])

const visibleVideos = computed(() => (
  props.limit > 0 ? props.videos.slice(0, props.limit) : props.videos
))
</script>

<template>
  <section class="giri-card p-4 md:p-5">
    <header class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-bold flex items-center gap-2">
        <Video :size="18" class="text-giri-pink" />{{ title }}
        <span class="text-xs font-normal text-giri-subtle">{{ videos.length }}</span>
      </h2>
      <button v-if="showMore && videos.length > visibleVideos.length" type="button"
        class="text-xs text-giri-gray hover:text-giri-pink flex items-center gap-1"
        @click="emit('view-all')">
        查看全部<ChevronRight :size="13" />
      </button>
    </header>

    <div v-if="!visibleVideos.length" class="text-center py-12 text-giri-subtle text-sm">
      {{ emptyText }}
    </div>
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <VideoCard v-for="video in visibleVideos" :key="video.id" :video="video" />
    </div>
  </section>
</template>
