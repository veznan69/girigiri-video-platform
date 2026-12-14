<script setup>
import { ElMessage } from 'element-plus'

defineProps({
  label: { type: String, required: true },
  icon: { type: [Object, Function], required: true },
  tip: { type: String, default: '敬请期待' }
})
</script>

<template>
  <button type="button" class="giri-icon-entry giri-placeholder" :title="`${label}：${tip}`" @click="ElMessage.info(tip)">
    <component :is="icon" :size="18" />
    <span>{{ label }}</span>
  </button>
</template>
