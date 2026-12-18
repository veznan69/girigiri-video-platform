<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Check, Plus, Zap } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'

const props = defineProps({
  video: { type: Object, required: true }
})

const router = useRouter()
const route = useRoute()
const store = useUserStore()
const isFollowing = ref(false)
const chargeSummary = ref({
  mine: { count: 0, amount: 0 },
  received: { count: 0, amount: 0 }
})

const avatarText = computed(() => (props.video.uploader || 'G').charAt(0).toUpperCase())

function requireLogin() {
  if (store.isLogin) return true
  router.push(`/auth?redirect=${encodeURIComponent(route.fullPath)}`)
  return false
}

async function loadChargeSummary() {
  if (!props.video?.user_id) return
  try {
    const data = await api.charges.summary(props.video.user_id)
    chargeSummary.value = {
      mine: data?.mine || { count: 0, amount: 0 },
      received: data?.received || { count: 0, amount: 0 }
    }
  } catch {
    // 拦截器已统一提示
  }
}

async function loadState() {
  if (!props.video?.user_id) return
  if (!store.isLogin) {
    isFollowing.value = false
    chargeSummary.value = { mine: { count: 0, amount: 0 }, received: { count: 0, amount: 0 } }
    return
  }
  try {
    const profile = await api.users.profile(props.video.user_id)
    isFollowing.value = Boolean(profile?.isFollowing)
  } catch {
    // 拦截器已统一提示
  }
  await loadChargeSummary()
}

async function toggleFollow() {
  if (!requireLogin()) return
  try {
    if (isFollowing.value) {
      await api.users.unfollow(props.video.user_id)
      isFollowing.value = false
      ElMessage.success('已取消关注')
    } else {
      await api.users.follow(props.video.user_id)
      isFollowing.value = true
      ElMessage.success('关注成功')
    }
  } catch {
    // 拦截器已统一提示
  }
}

async function charge() {
  if (!requireLogin()) return
  try {
    const { value } = await ElMessageBox.prompt('请选择充电金额（1 / 2 / 5 / 10 / 20 / 50 / 100）', '模拟充电', {
      confirmButtonText: '确认充电',
      cancelButtonText: '取消',
      inputPattern: /^(1|2|5|10|20|50|100)$/,
      inputErrorMessage: '请选择有效充电金额',
      inputValue: '10'
    })
    await api.charges.create({ toUserId: props.video.user_id, amount: Number(value) })
    ElMessage.success('模拟充电成功，已生成充电订单')
    await loadChargeSummary()
  } catch {
    // 用户取消或请求失败均由统一提示处理
  }
}

watch(() => props.video?.user_id, loadState)
onMounted(loadState)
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
      <button type="button" class="giri-btn-ghost flex-1 !px-2 !py-2 !rounded-lg !text-xs" title="模拟充电，不产生真实支付" @click="charge">
        <Zap :size="14" />模拟充电
      </button>
      <button type="button" class="flex-1 !px-2 !py-2 !rounded-lg !text-xs transition"
        :class="isFollowing ? 'giri-btn-ghost !text-giri-pink !border-giri-pink' : 'giri-btn-primary'"
        @click="toggleFollow">
        <Check v-if="isFollowing" :size="14" />
        <Plus v-else :size="14" />
        {{ isFollowing ? '已关注' : '关注' }}
      </button>
    </div>

    <div class="mt-3 pt-3 border-t border-giri-border text-xs text-giri-subtle space-y-1">
      <p>收到 {{ chargeSummary.received.count }} 次模拟充电 · 累计 {{ chargeSummary.received.amount }}</p>
      <p v-if="chargeSummary.mine.count">你已为 TA 充电 {{ chargeSummary.mine.count }} 次 · {{ chargeSummary.mine.amount }}</p>
    </div>
  </div>
</template>
