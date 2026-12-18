<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Zap } from 'lucide-vue-next'

const props = defineProps({
  video: { type: Object, required: true }
})

const avatarText = computed(() => (props.video.uploader || 'G').charAt(0).toUpperCase())
const notify = () => ElMessage.info('敬请期待')
</script>

<template>
  <div class="bg-white border border-giri-border rounded-lg p-4">
    <RouterLink :to="`/user/${video.user_id}`" class="flex items-center gap-3 group" title="进入UP主空间">
      <div class="w-11 h-11 rounded-full bg-pink-100 text-giri-deep grid place-items-center font-bold shrink-0 group-hover:ring-2 group-hover:ring-giri-pink transition">{{ avatarText }}</div>
      <div class="min-w-0">
        <p class="font-semibold truncate group-hover:text-giri-pink transition">{{ video.uploader || 'girigiri UP主' }}</p>
        <p class="text-xs text-giri-subtle mt-0.5">视频作者</p>
      </div>
    </RouterLink>
    <div class="flex gap-2 mt-4">
      <button type="button" class="giri-btn-ghost giri-placeholder flex-1 !px-2 !py-2 !rounded-lg !text-xs" @click="notify"><Zap :size="14" />充电</button>
      <button type="button" class="giri-btn-ghost giri-placeholder flex-1 !px-2 !py-2 !rounded-lg !text-xs" @click="notify"><Plus :size="14" />关注</button>
    </div>
  </div>
</template>
