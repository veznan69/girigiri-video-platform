<script setup>
import { RouterLink } from 'vue-router'
import { onCoverError, resolveCover } from '../utils/cover'

defineProps({
  videos: { type: Array, default: () => [] }
})
</script>

<template>
  <div class="w-full h-full min-h-[220px] rounded-lg overflow-hidden bg-giri-dark">
    <div v-if="!videos.length" class="giri-skeleton w-full h-full"></div>
    <el-carousel v-else height="100%" arrow="hover" class="hero-carousel">
      <el-carousel-item v-for="item in videos" :key="item.id">
        <RouterLink :to="`/video/${item.id}`" class="block relative w-full h-full overflow-hidden group">
          <img :src="resolveCover(item.cover)" :alt="item.title" @error="onCoverError" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"></div>
          <div class="absolute left-4 right-4 bottom-12 text-white">
            <h3 class="text-lg font-bold line-clamp-2 drop-shadow">{{ item.title }}</h3>
          </div>
        </RouterLink>
      </el-carousel-item>
    </el-carousel>
  </div>
</template>

<style scoped>
.hero-carousel { height: 100%; }
.hero-carousel :deep(.el-carousel__container) { height: 100% !important; border-radius: 8px; overflow: hidden; }
.hero-carousel :deep(.el-carousel__indicators--horizontal) { bottom: 10px; }
.hero-carousel :deep(.el-carousel__button) { width: 6px; height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.6); }
.hero-carousel :deep(.is-active .el-carousel__button) { background: #fb7299; }
</style>
