<script setup>
import { RotateCcw } from 'lucide-vue-next'

const props = defineProps({
  visible: { type: Boolean, default: false },
  modelValue: { type: Object, required: true }
})

const emit = defineEmits(['update:visible', 'update:modelValue'])

const modules = [
  { key: 'profile', label: '个人资料' },
  { key: 'stats', label: '数据概览' },
  { key: 'videos', label: '投稿视频' },
  { key: 'dynamics', label: '最近动态' },
  { key: 'collections', label: '合集与系列' },
  { key: 'favorites', label: '收藏视频' },
  { key: 'comments', label: '最近评论' },
  { key: 'interactions', label: '最近互动' }
]

const defaults = Object.fromEntries(modules.map((item) => [item.key, true]))

function toggle(key, value) {
  emit('update:modelValue', { ...props.modelValue, [key]: value })
}

function reset() {
  emit('update:modelValue', { ...defaults })
}

function close() {
  emit('update:visible', false)
}
</script>

<template>
  <el-dialog :model-value="visible" title="空间模块设置" width="480px" @update:model-value="emit('update:visible', $event)">
    <p class="text-sm text-giri-gray mb-4">选择主页中展示的模块，设置只保存在当前浏览器，仅对你可见。</p>
    <div class="grid grid-cols-2 gap-3">
      <label v-for="item in modules" :key="item.key"
        class="flex items-center gap-2 rounded-lg border border-giri-border px-3 py-2.5 cursor-pointer hover:border-giri-pink transition">
        <el-checkbox :model-value="Boolean(modelValue[item.key])" @change="toggle(item.key, $event)">
          <span class="text-sm">{{ item.label }}</span>
        </el-checkbox>
      </label>
    </div>
    <template #footer>
      <button type="button" class="giri-btn-ghost !py-1.5 !text-xs" @click="reset">
        <RotateCcw :size="13" />恢复默认
      </button>
      <el-button type="primary" @click="close">完成</el-button>
    </template>
  </el-dialog>
</template>
