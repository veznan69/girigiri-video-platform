<script setup>
import { Heart, Coins, Star } from 'lucide-vue-next'

const props = defineProps({
  state: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['interact'])

const items = [
  { key: 'like', label: '点赞', icon: Heart },
  { key: 'coin', label: '投币', icon: Coins },
  { key: 'favorite', label: '收藏', icon: Star }
]
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 py-4">
    <button v-for="item in items" :key="item.key" type="button"
      class="giri-btn-ghost !px-4 !py-2 !rounded-lg"
      :class="state[item.key] ? '!bg-pink-50 !border-giri-pink !text-giri-pink' : ''"
      :aria-pressed="Boolean(state[item.key])"
      @click="emit('interact', item.key)">
      <component :is="item.icon" :size="17" :fill="state[item.key] ? 'currentColor' : 'none'" />
      {{ state[item.key] ? `已${item.label}` : item.label }}
    </button>
  </div>
</template>
