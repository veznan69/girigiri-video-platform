<script setup>
import { MapPin } from 'lucide-vue-next'

const props = defineProps({
  location: { type: String, default: '' },
  latitude: { type: [Number, String], default: null },
  longitude: { type: [Number, String], default: null }
})

const keyPlaceholder = import.meta.env.VITE_AMAP_KEY || 'YOUR_AMAP_KEY'
</script>

<template>
  <div class="giri-card overflow-hidden">
    <div class="h-40 relative bg-gradient-to-br from-sky-50 to-pink-50 grid place-items-center"
      style="background-image: linear-gradient(rgba(0,174,236,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,174,236,.08) 1px, transparent 1px); background-size: 24px 24px;">
      <MapPin :size="38" class="text-giri-pink drop-shadow" />
      <span class="absolute bottom-2 right-3 text-[10px] text-giri-gray">高德地图占位容器</span>
    </div>
    <div class="p-4">
      <p class="font-bold mb-1">{{ props.location || '拍摄地点未标注' }}</p>
      <p v-if="props.latitude && props.longitude" class="giri-muted">{{ props.latitude }}, {{ props.longitude }}</p>
      <p class="giri-muted mt-2">Key：{{ keyPlaceholder }}（正式使用时替换为真实高德 JS API Key）</p>
    </div>
  </div>
</template>
