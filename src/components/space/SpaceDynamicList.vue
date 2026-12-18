<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import moment from 'moment'
import {
  ChevronRight, Heart, Image as ImageIcon, MessageCircle, Pencil,
  Plus, Send, Trash2, Video, X
} from 'lucide-vue-next'
import { api } from '../../api'
import { useUserStore } from '../../stores'

const props = defineProps({
  userId: { type: [Number, String], required: true },
  isOwner: { type: Boolean, default: false },
  showComposer: { type: Boolean, default: true },
  showAll: { type: Boolean, default: false },
  limit: { type: Number, default: 0 },
  videos: { type: Array, default: () => [] },
  title: { type: String, default: '动态' }
})

const emit = defineEmits(['count-change', 'view-all'])
const userStore = useUserStore()

const items = ref([])
const total = ref(0)
const loading = ref(false)
const composing = ref(false)
const draft = ref({ content: '', images: '', videoId: null })
const editingId = ref(null)
const editDraft = ref({ content: '', images: '', videoId: null })

async function load() {
  loading.value = true
  try {
    const data = await api.dynamics.list({
      userId: props.userId,
      pageSize: props.limit || 50
    })
    items.value = data?.list || []
    total.value = Number(data?.total) || items.value.length
    emit('count-change', total.value)
  } catch {
    items.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function parseImages(value) {
  return String(value || '')
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function needLogin() {
  if (userStore.isLogin) return false
  ElMessage.warning('请先登录后再操作')
  return true
}

async function createDynamic() {
  if (needLogin()) return
  const content = draft.value.content.trim()
  if (!content) return ElMessage.warning('请输入动态内容')
  try {
    await api.dynamics.create({
      content,
      images: parseImages(draft.value.images),
      videoId: draft.value.videoId || null
    })
    draft.value = { content: '', images: '', videoId: null }
    composing.value = false
    await load()
    ElMessage.success('动态发布成功')
  } catch {
    // 请求拦截器已统一提示错误
  }
}

function startEdit(item) {
  editingId.value = item.id
  editDraft.value = {
    content: item.content || '',
    images: (item.images || []).join('\n'),
    videoId: item.video_id || null
  }
}

function cancelEdit() {
  editingId.value = null
}

async function saveEdit() {
  if (needLogin()) return
  const content = editDraft.value.content.trim()
  if (!content) return ElMessage.warning('请输入动态内容')
  try {
    await api.dynamics.update(editingId.value, {
      content,
      images: parseImages(editDraft.value.images),
      videoId: editDraft.value.videoId || null
    })
    editingId.value = null
    await load()
    ElMessage.success('动态已更新')
  } catch {
    // 请求拦截器已统一提示错误
  }
}

async function removeDynamic(id) {
  if (needLogin()) return
  try {
    await ElMessageBox.confirm('确定删除这条动态吗？删除后无法恢复。', '删除动态', { type: 'warning' })
    await api.dynamics.remove(id)
    await load()
    ElMessage.success('动态已删除')
  } catch {
    // 请求拦截器已统一提示错误
  }
}

async function toggleLike(item) {
  if (needLogin()) return
  try {
    await api.dynamics.toggleLike(item.id)
    await load()
  } catch {
    // 请求拦截器已统一提示错误
  }
}

function formatTime(value) {
  return value ? moment(value).format('YYYY-MM-DD HH:mm') : ''
}

onMounted(load)
watch(() => [props.userId, props.limit], load)
</script>

<template>
  <section class="giri-card p-4 md:p-5">
    <header class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-bold flex items-center gap-2">
        <MessageCircle :size="18" class="text-giri-pink" />{{ title }}
        <span class="text-xs font-normal text-giri-subtle">{{ total }}</span>
      </h2>
      <div class="flex items-center gap-3">
        <button v-if="isOwner && showComposer" type="button" class="giri-btn-primary !py-1.5 !px-3 !text-xs"
          @click="composing = !composing">
          <X v-if="composing" :size="14" />
          <Plus v-else :size="14" />{{ composing ? '收起' : '发布动态' }}
        </button>
        <button v-if="!showAll && total > items.length" type="button"
          class="text-xs text-giri-gray hover:text-giri-pink flex items-center gap-1"
          @click="emit('view-all')">
          查看全部<ChevronRight :size="13" />
        </button>
      </div>
    </header>

    <div v-if="composing && isOwner" class="rounded-lg border border-giri-border bg-giri-light/50 p-3 mb-4">
      <textarea v-model="draft.content" rows="3" maxlength="1000" placeholder="分享你的最新动态..."
        class="w-full rounded-lg border border-giri-border px-3 py-2 text-sm outline-none focus:border-giri-pink resize-none"></textarea>
      <div class="mt-2 grid gap-2 md:grid-cols-2">
        <input v-model="draft.images" type="text" placeholder="配图链接，多个链接用逗号或换行分隔"
          class="w-full rounded-lg border border-giri-border px-3 py-2 text-xs bg-white" />
        <select v-if="videos.length" v-model="draft.videoId"
          class="w-full rounded-lg border border-giri-border px-3 py-2 text-xs bg-white">
          <option :value="null">不关联视频</option>
          <option v-for="video in videos" :key="video.id" :value="video.id">{{ video.title }}</option>
        </select>
      </div>
      <div class="flex justify-end gap-2 mt-3">
        <button type="button" class="giri-btn-ghost !py-1.5 !text-xs" @click="composing = false">取消</button>
        <button type="button" class="giri-btn-primary !py-1.5 !text-xs" @click="createDynamic">
          <Send :size="13" />发布
        </button>
      </div>
    </div>

    <div v-if="loading" class="text-center py-10 text-sm text-giri-subtle">加载中...</div>
    <div v-else-if="!items.length" class="text-center py-12 text-sm text-giri-subtle">还没有发布动态</div>

    <div v-else class="space-y-4">
      <article v-for="item in items" :key="item.id" class="border-b border-giri-border last:border-0 pb-4 last:pb-0">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-full bg-pink-50 text-giri-deep grid place-items-center font-bold shrink-0 overflow-hidden">
            <img v-if="item.avatar" :src="item.avatar" :alt="item.username" class="w-full h-full object-cover" />
            <span v-else>{{ item.username?.charAt(0).toUpperCase() }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm font-semibold truncate">{{ item.username }}</p>
                <p class="text-[11px] text-giri-subtle">{{ moment(item.created_at).format('YYYY-MM-DD HH:mm') }}</p>
              </div>
              <div v-if="isOwner && editingId !== item.id" class="flex items-center gap-1 shrink-0">
                <button type="button" class="text-giri-subtle hover:text-giri-pink p-1" title="编辑" @click="startEdit(item)">
                  <Pencil :size="14" />
                </button>
                <button type="button" class="text-giri-subtle hover:text-giri-deep p-1" title="删除" @click="removeDynamic(item.id)">
                  <Trash2 :size="14" />
                </button>
              </div>
            </div>

            <template v-if="editingId === item.id">
              <textarea v-model="editDraft.content" rows="3"
                class="mt-2 w-full rounded-lg border border-giri-border p-2 text-sm focus:border-giri-pink outline-none"></textarea>
              <input v-model="editDraft.images" placeholder="配图链接，多个用换行分隔"
                class="mt-2 w-full rounded-lg border border-giri-border p-2 text-xs outline-none focus:border-giri-pink" />
              <div class="mt-2 flex gap-2">
                <button type="button" class="giri-btn-ghost !py-1 !px-3 !text-xs" @click="cancelEdit">
                  <X :size="12" />取消
                </button>
                <button type="button" class="giri-btn-primary !py-1 !px-3 !text-xs" @click="saveEdit">保存</button>
              </div>
            </template>
            <template v-else>
              <p class="mt-2 text-sm leading-6 whitespace-pre-wrap break-words">{{ item.content }}</p>

              <div v-if="item.images?.length" class="mt-3 flex flex-wrap gap-2">
                <img v-for="(image, index) in item.images.slice(0, 4)" :key="index" :src="image" :alt="`动态配图 ${index + 1}`"
                  class="w-24 h-24 object-cover rounded-lg border border-giri-border" />
              </div>

              <RouterLink v-if="item.video_id" :to="`/video/${item.video_id}`"
                class="mt-3 inline-flex items-center gap-2 rounded-lg bg-giri-light px-3 py-2 text-xs hover:text-giri-pink transition">
                <Video :size="14" />
                <span class="max-w-[240px] truncate">{{ item.video_title || '查看关联视频' }}</span>
              </RouterLink>

              <div class="mt-3 flex items-center gap-4 text-xs text-giri-subtle">
                <button type="button" class="flex items-center gap-1 hover:text-giri-pink transition"
                  :class="item.liked ? 'text-giri-pink' : ''" @click="toggleLike(item)">
                  <Heart :size="14" :fill="item.liked ? 'currentColor' : 'none'" />{{ item.like_count || 0 }}
                </button>
                <span v-if="item.video_id" class="flex items-center gap-1">
                  <ImageIcon :size="14" />{{ item.images?.length || 0 }} 张配图
                </span>
              </div>
            </template>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
