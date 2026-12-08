<script setup>
import { computed, ref } from 'vue'
import { Send, Palette } from 'lucide-vue-next'

const props = defineProps({
  list: { type: Array, default: () => [] },
  currentTime: { type: Number, default: 0 }
})
const emit = defineEmits(['send'])

const text = ref('')
const color = ref('#FFFFFF')
const mode = ref('scroll')

const visible = computed(() => {
  return props.list
    .filter((item) => item.time_point >= props.currentTime - 1 && item.time_point <= props.currentTime + 4)
    .slice(-24)
})

function submit() {
  if (!text.value.trim()) return
  emit('send', { content: text.value.trim(), color: color.value, mode: mode.value })
  text.value = ''
}
</script>

<template>
  <div class="relative">
    <div class="relative w-full aspect-video overflow-hidden rounded-xl bg-black">
      <slot />
      <div class="absolute inset-0 pointer-events-none">
        <div v-for="(item, index) in visible" :key="item.id"
          class="absolute whitespace-nowrap font-bold text-shadow"
          :class="item.mode === 'top' ? 'left-1/2 -translate-x-1/2' : item.mode === 'bottom' ? 'left-1/2 -translate-x-1/2 bottom-8' : 'dm-scroll top-8'"
          :style="{
            top: item.mode === 'top' ? `${12 + (index % 4) * 34}px` : undefined,
            color: item.color || '#FFFFFF',
            animationDelay: item.mode === 'scroll' ? `${(index % 5) * 0.4}s` : undefined
          }">
          {{ item.content }}
        </div>
      </div>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2">
      <div class="relative flex-1 min-w-[180px]">
        <input v-model="text" type="text" placeholder="发个友善的弹幕见证当下..."
          class="w-full h-10 pl-4 pr-12 rounded-full bg-giri-light border border-transparent focus:border-giri-pink focus:bg-white outline-none transition"
          @keyup.enter="submit" />
        <Palette :size="16" class="absolute right-10 top-3 text-giri-gray" />
        <input v-model="color" type="color" class="absolute right-3 top-2 w-6 h-6 border-0 bg-transparent cursor-pointer" />
      </div>
      <select v-model="mode" class="h-10 px-3 rounded-full bg-white border border-giri-border text-sm outline-none focus:border-giri-pink">
        <option value="scroll">滚动</option>
        <option value="top">顶部</option>
        <option value="bottom">底部</option>
      </select>
      <button type="button" class="giri-btn-primary !px-4 !py-2.5" @click="submit"><Send :size="16" />发送</button>
    </div>
    <p class="giri-muted mt-2">当前时间轴可见 {{ visible.length }} 条弹幕 · 发弹幕前请先登录并遵守社区规范</p>
  </div>
</template>

<style scoped>
.text-shadow { text-shadow: 0 1px 3px rgba(0, 0, 0, .9); }
</style>
