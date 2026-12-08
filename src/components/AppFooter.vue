<script setup>
const links = ['关于我们', '帮助中心', '社区规范', '联系我们']
</script>

<template>
  <footer class="border-t border-giri-border bg-white text-giri-gray text-xs">
    <div class="max-w-[1280px] mx-auto px-5 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
      <div>
        <div class="font-extrabold text-giri-dark text-base mb-1">girigiri 视频分享平台</div>
        <p>发现有趣、积极、健康的视频内容 · Web开发技术综合实训项目</p>
      </div>
      <div class="flex flex-wrap gap-4">
        <a v-for="link in links" :key="link" href="#" class="hover:text-giri-pink">{{ link }}</a>
      </div>
      <p>备案信息占位 · 仅用于课程演示</p>
    </div>
  </footer>
</template>
