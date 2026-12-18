<script setup>
import { Users } from 'lucide-vue-next'

defineProps({
  users: { type: Array, default: () => [] },
  title: { type: String, default: '用户列表' },
  emptyText: { type: String, default: '暂无用户' }
})
</script>

<template>
  <section class="giri-card p-4 md:p-5">
    <h2 class="text-lg font-bold flex items-center gap-2 mb-4">
      <Users :size="18" class="text-giri-pink" />{{ title }}
      <span class="text-xs font-normal text-giri-subtle">{{ users.length }}</span>
    </h2>
    <div v-if="!users.length" class="text-center py-10 text-sm text-giri-subtle">{{ emptyText }}</div>
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <RouterLink v-for="user in users" :key="user.id" :to="`/user/${user.id}`"
        class="flex items-center gap-3 rounded-lg border border-giri-border p-3 transition hover:border-giri-pink hover:bg-pink-50/40">
        <div class="w-10 h-10 rounded-full bg-pink-50 text-giri-deep grid place-items-center font-bold shrink-0 overflow-hidden">
          <img v-if="user.avatar" :src="user.avatar" :alt="user.username" class="w-full h-full object-cover" />
          <span v-else>{{ user.username?.charAt(0).toUpperCase() }}</span>
        </div>
        <div class="min-w-0">
          <p class="text-sm font-semibold truncate">{{ user.username }}</p>
          <p class="text-xs text-giri-subtle truncate">{{ user.bio || '进入 TA 的空间' }}</p>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
