<script setup>
import { ElMessage } from 'element-plus'

const links = ['关于我们', '帮助中心', '社区规范', '联系我们']
const notify = () => ElMessage.info('敬请期待')
</script>

<template>
  <footer class="border-t border-giri-border bg-white text-giri-subtle text-xs">
    <div class="giri-container py-8 flex flex-col md:flex-row items-center justify-between gap-4">
      <div>
        <div class="font-extrabold text-giri-dark text-base mb-1">girigiri 视频分享平台</div>
        <p>发现有趣、积极、健康的视频内容 · Web开发技术综合实训项目</p>
      </div>
      <div class="flex flex-wrap gap-4">
        <button v-for="link in links" :key="link" type="button" class="hover:text-giri-pink" @click="notify">{{ link }}</button>
      </div>
      <p>备案信息占位 · 仅用于课程演示</p>
    </div>
  </footer>
</template>
