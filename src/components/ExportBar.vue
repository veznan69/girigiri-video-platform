<script setup>
import { ElMessage } from 'element-plus'
import { FileSpreadsheet, FileText, FileDown, Download } from 'lucide-vue-next'
import { api, downloadBlob } from '../api'

const actions = [
  { key: 'excel', label: '导出 Excel', ext: 'xlsx', icon: FileSpreadsheet },
  { key: 'pdf', label: '导出 PDF', ext: 'pdf', icon: FileText },
  { key: 'word', label: '导出 Word', ext: 'docx', icon: FileDown }
]

async function run(item) {
  try {
    const blob = await api.export[item.key]()
    downloadBlob(blob, `girigiri-orders.${item.ext}`)
    ElMessage.success(`${item.label} 已开始下载`)
  } catch (error) {
    console.error('[export]', error)
  }
}
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <button v-for="item in actions" :key="item.key" type="button" class="giri-btn-ghost !px-3 !py-2 text-sm" @click="run(item)">
      <component :is="item.icon" :size="16" />{{ item.label }}
    </button>
  </div>
</template>
