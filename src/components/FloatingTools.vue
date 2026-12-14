<script setup>
import { RefreshCw, ArrowUp } from 'lucide-vue-next'

defineEmits(['shuffle'])

function backToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="fixed right-4 bottom-24 z-40 flex flex-col gap-2">
    <button type="button" class="w-11 h-11 rounded-full bg-white border border-giri-border shadow-card grid place-items-center text-giri-gray hover:text-giri-pink hover:border-giri-pink transition" title="换一换" @click="$emit('shuffle')">
      <RefreshCw :size="18" />
    </button>
    <button type="button" class="w-11 h-11 rounded-full bg-white border border-giri-border shadow-card grid place-items-center text-giri-gray hover:text-giri-pink hover:border-giri-pink transition" title="回到顶部" @click="backToTop">
      <ArrowUp :size="18" />
    </button>
  </div>
</template>
