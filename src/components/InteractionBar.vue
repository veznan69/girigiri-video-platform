<script setup>
import { Heart, Coins, Star, Share2 } from 'lucide-vue-next'

const emit = defineEmits(['interact'])

const items = [
  { key: 'like', label: '点赞', icon: Heart },
  { key: 'coin', label: '投币', icon: Coins },
  { key: 'favorite', label: '收藏', icon: Star },
  { key: 'share', label: '分享', icon: Share2 }
]
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 py-4">
    <button v-for="item in items" :key="item.key" type="button"
      class="giri-btn-ghost !px-4 !py-2 !rounded-lg" @click="emit('interact', item.key)">
      <component :is="item.icon" :size="17" />{{ item.label }}
    </button>
  </div>
</template>
