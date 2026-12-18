<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ChevronRight, FolderOpen, Pencil, Plus, Trash2, Video } from 'lucide-vue-next'
import { api } from '../../api'
import { onCoverError, resolveCover } from '../../utils/cover'

const props = defineProps({
  userId: { type: [Number, String], required: true },
  isOwner: { type: Boolean, default: false },
  limit: { type: Number, default: 0 },
  videos: { type: Array, default: () => [] },
  title: { type: String, default: '合集和系列' }
})

const emit = defineEmits(['view-all'])

const items = ref([])
const total = ref(0)
const loading = ref(false)
const formVisible = ref(false)
const editingId = ref(null)
const form = reactive({ title: '', description: '', cover: '', type: 'collection', videoIds: [] })
const detailVisible = ref(false)
const detail = ref(null)

async function load() {
  loading.value = true
  try {
    const data = await api.collections.list({ userId: props.userId, pageSize: props.limit || 50 })
    items.value = data?.list || []
    total.value = items.value.length
  } catch {
    items.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function resetForm() {
  editingId.value = null
  Object.assign(form, { title: '', description: '', cover: '', type: 'collection', videoIds: [] })
}

function openCreate() {
  resetForm()
  formVisible.value = true
}

async function openEdit(item) {
  try {
    const data = await api.collections.detail(item.id)
    editingId.value = item.id
    Object.assign(form, {
      title: data.title || '',
      description: data.description || '',
      cover: data.cover || '',
      type: data.type || 'collection',
      videoIds: (data.videos || []).map((video) => video.id)
    })
    formVisible.value = true
  } catch {
    // 请求拦截器已统一提示错误
  }
}

async function saveCollection() {
  const title = form.title.trim()
  if (!title) return ElMessage.warning('请输入合集名称')
  const payload = {
    title,
    description: form.description.trim(),
    cover: form.cover.trim(),
    type: form.type,
    videoIds: form.videoIds
  }
  try {
    if (editingId.value) {
      await api.collections.update(editingId.value, payload)
      ElMessage.success('合集已更新')
    } else {
      await api.collections.create(payload)
      ElMessage.success('合集已创建')
    }
    formVisible.value = false
    await load()
  } catch {
    // 请求拦截器已统一提示错误
  }
}

async function removeCollection(id) {
  try {
    await ElMessageBox.confirm('删除后合集内的视频关联也会被移除，确定继续吗？', '删除合集', { type: 'warning' })
    await api.collections.remove(id)
    await load()
    ElMessage.success('合集已删除')
  } catch {
    // 请求拦截器已统一提示错误
  }
}

async function openDetail(id) {
  try {
    detail.value = await api.collections.detail(id)
    detailVisible.value = true
  } catch {
    // 请求拦截器已统一提示错误
  }
}

function coverStyle(item) {
  if (!item.cover) {
    return { backgroundImage: 'linear-gradient(135deg, #FB7299 0%, #00AEEC 100%)' }
  }
  return {
    backgroundImage: `url("${String(item.cover).replace(/"/g, '')}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }
}

function typeLabel(type) {
  return type === 'series' ? '系列' : '合集'
}

onMounted(load)
watch(() => [props.userId, props.limit], load)
</script>

<template>
  <section class="giri-card p-4 md:p-5">
    <header class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-bold flex items-center gap-2">
        <FolderOpen :size="18" class="text-giri-pink" />{{ title }}
        <span class="text-xs font-normal text-giri-subtle">{{ total }}</span>
      </h2>
      <div class="flex items-center gap-3">
        <button v-if="isOwner" type="button" class="text-xs text-giri-pink flex items-center gap-1 hover:text-giri-deep"
          @click="openCreate">
          <Plus :size="13" />新建
        </button>
        <button v-if="limit > 0 && total > items.length" type="button"
          class="text-xs text-giri-gray hover:text-giri-pink flex items-center gap-1" @click="emit('view-all')">
          查看全部<ChevronRight :size="13" />
        </button>
      </div>
    </header>

    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div v-for="n in 2" :key="n" class="h-32 giri-skeleton rounded-lg"></div>
    </div>
    <div v-else-if="!items.length" class="text-center py-12 text-sm text-giri-subtle">
      还没有创建合集或系列
    </div>
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <article v-for="item in items" :key="item.id"
        class="border border-giri-border rounded-lg overflow-hidden cursor-pointer hover:border-giri-pink transition group"
        @click="openDetail(item.id)">
        <div class="h-24" :style="coverStyle(item)"></div>
        <div class="p-3">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-sm truncate group-hover:text-giri-pink">{{ item.title }}</h3>
            <span class="shrink-0 text-[11px] px-1.5 py-0.5 rounded bg-pink-50 text-giri-deep">{{ typeLabel(item.type) }}</span>
          </div>
          <p class="mt-1 text-xs text-giri-subtle line-clamp-1">{{ item.description || '暂无合集简介' }}</p>
          <div class="mt-2 flex items-center justify-between text-[11px] text-giri-subtle">
            <span>{{ item.item_count || 0 }} 个视频</span>
            <div v-if="isOwner" class="flex items-center gap-2">
              <button type="button" class="hover:text-giri-pink" title="编辑" @click.stop="openEdit(item)"><Pencil :size="13" /></button>
              <button type="button" class="hover:text-giri-deep" title="删除" @click.stop="removeCollection(item.id)"><Trash2 :size="13" /></button>
            </div>
          </div>
        </div>
      </article>
    </div>

    <el-dialog v-model="formVisible" :title="editingId ? '编辑合集' : '新建合集'" width="560px">
      <div class="space-y-4">
        <div>
          <label class="block text-xs text-giri-gray mb-1">名称</label>
          <el-input v-model="form.title" maxlength="100" placeholder="给合集起个名字" />
        </div>
        <div>
          <label class="block text-xs text-giri-gray mb-1">类型</label>
          <el-select v-model="form.type" class="w-full">
            <el-option label="合集" value="collection" />
            <el-option label="系列" value="series" />
          </el-select>
        </div>
        <div>
          <label class="block text-xs text-giri-gray mb-1">简介</label>
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="简单介绍这个合集" />
        </div>
        <div>
          <label class="block text-xs text-giri-gray mb-1">封面链接（可选）</label>
          <el-input v-model="form.cover" placeholder="https://..." />
        </div>
        <div>
          <label class="block text-xs text-giri-gray mb-1">选择视频</label>
          <el-select v-model="form.videoIds" multiple filterable collapse-tags class="w-full" placeholder="选择视频加入合集">
            <el-option v-for="video in videos" :key="video.id" :label="video.title" :value="video.id" />
          </el-select>
        </div>
      </div>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="saveCollection">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" :title="detail?.title || '合集详情'" width="640px">
      <p v-if="detail?.description" class="text-sm text-giri-gray mb-3">{{ detail.description }}</p>
      <div v-if="!detail?.videos?.length" class="text-center py-10 text-sm text-giri-subtle">合集中还没有视频</div>
      <div v-else class="space-y-2">
        <RouterLink v-for="video in detail.videos" :key="video.id" :to="`/video/${video.id}`"
          class="flex gap-3 p-2 rounded-lg hover:bg-giri-light transition">
          <img :src="resolveCover(video.cover)" :alt="video.title" @error="onCoverError" class="w-24 h-14 object-cover rounded bg-giri-dark shrink-0" />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium truncate">{{ video.title }}</p>
            <p class="text-xs text-giri-subtle mt-1">{{ video.category_name || '视频' }} · {{ video.views || 0 }} 次播放</p>
          </div>
          <Video :size="15" class="text-giri-subtle shrink-0 self-center" />
        </RouterLink>
      </div>
    </el-dialog>
  </section>
</template>
