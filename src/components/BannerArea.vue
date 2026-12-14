<script setup>
import AppHeader from './AppHeader.vue'
</script>

<template>
  <div class="relative z-40">
    <div class="hero-gradient h-[120px] relative overflow-hidden">
      <div class="absolute inset-0 opacity-25" style="background-image: radial-gradient(circle at 20% 120%, #fff 0, transparent 45%), radial-gradient(circle at 80% -20%, #fff 0, transparent 40%)"></div>
      <AppHeader />
      <div class="giri-container h-full flex items-center relative pt-16">
        <div class="text-white">
          <div class="text-3xl font-black tracking-tight drop-shadow-sm leading-none">girigiri</div>
          <p class="mt-1 text-xs opacity-90 leading-none">发现有趣、积极、健康的视频内容</p>
        </div>
      </div>
      <div class="absolute right-10 top-16 w-20 h-20 rounded-full border-4 border-white/20 float-soft hidden md:block"></div>
    </div>
  </div>
</template>
