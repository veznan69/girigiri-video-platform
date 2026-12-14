<script setup>
import { computed, ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'

const props = defineProps({
  list: { type: Array, default: () => [] }
})
const emit = defineEmits(['seek'])

const open = ref(true)
const sorted = computed(() => [...props.list].sort((a, b) => a.time_point - b.time_point))

function fmt(value) {
  const n = Math.max(0, Number(value) || 0)
  const m = String(Math.floor(n / 60)).padStart(2, '0')
  const s = String(Math.floor(n % 60)).padStart(2, '0')
  return `${m}:${s}`
}
</script>

<template>
  <div class="bg-white border border-giri-border rounded-lg overflow-hidden">
    <button type="button" class="w-full flex items-center justify-between px-4 py-3 font-semibold text-sm hover:bg-giri-light transition" @click="open = !open">
      <span>弹幕列表 · {{ sorted.length }}</span>
      <ChevronDown :size="16" class="transition" :class="open ? 'rotate-180' : ''" />
    </button>
    <div v-if="open" class="max-h-64 overflow-y-auto border-t border-giri-border">
      <div v-if="!sorted.length" class="text-center py-8 text-xs text-giri-subtle">还没有弹幕</div>
      <button v-for="item in sorted" :key="item.id" type="button"
        class="w-full flex items-center gap-3 px-4 py-2 text-left text-xs hover:bg-giri-light transition" @click="emit('seek', item.time_point)">
        <span class="text-giri-pink font-mono shrink-0">{{ fmt(item.time_point) }}</span>
        <span class="truncate" :style="{ color: item.color || '#61666D' }">{{ item.content }}</span>
      </button>
    </div>
  </div>
</template>
