<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { UploadCloud, Video, Image, CheckCircle2, Loader2, WandSparkles } from 'lucide-vue-next'
import { api } from '../api'

const router = useRouter()
const categories = ref([])
const videoFile = ref(null)
const coverFile = ref(null)
const coverInput = ref(null)
const frames = ref([])
const selectedFrame = ref(null)
const extracting = ref(false)
const progress = ref(0)
const uploading = ref(false)
const result = ref(null)

const form = reactive({
  title: '',
  categoryId: 1,
  description: ''
})

const steps = [
  { label: '选择文件', done: () => Boolean(videoFile.value) },
  { label: '填写信息', done: () => Boolean(form.title) },
  { label: '设置封面', done: () => Boolean(coverFile.value || selectedFrame.value) },
  { label: '上传切片', done: () => Boolean(result.value) }
]

function onVideoChange(event) {
  videoFile.value = event.target.files?.[0] || null
  frames.value = []
  selectedFrame.value = null
  if (videoFile.value && !form.title) {
    form.title = videoFile.value.name.replace(/\.[^.]+$/, '')
  }
}

function onCoverChange(event) {
  coverFile.value = event.target.files?.[0] || null
  if (coverFile.value) selectedFrame.value = null
}

function chooseFrame(frame) {
  selectedFrame.value = frame
  coverFile.value = null
  if (coverInput.value) coverInput.value.value = ''
}

async function extractCovers() {
  if (!videoFile.value) {
    ElMessage.error('请先选择视频文件')
    return
  }
  extracting.value = true
  try {
    const formData = new FormData()
    formData.append('video', videoFile.value)
    const data = await api.upload.frames(formData)
    frames.value = Array.isArray(data?.frames) ? data.frames : []
    selectedFrame.value = frames.value[0] || null
    coverFile.value = null
    if (coverInput.value) coverInput.value.value = ''
    ElMessage.success(frames.value.length ? `已获取 ${frames.value.length} 张候选封面` : '视频太短，未能截取候选帧')
  } finally {
    extracting.value = false
  }
}

async function submit() {
  if (!videoFile.value) {
    ElMessage.error('请先选择视频文件')
    return
  }
  if (!form.title.trim()) {
    ElMessage.error('请填写视频标题')
    return
  }

  const formData = new FormData()
  formData.append('video', videoFile.value)
  if (coverFile.value) {
    formData.append('cover', coverFile.value)
  } else if (selectedFrame.value) {
    formData.append('coverUrl', selectedFrame.value.url)
  }
  Object.entries(form).forEach(([key, value]) => formData.append(key, String(value)))

  uploading.value = true
  progress.value = 0
  try {
    const uploaded = await api.upload.video(formData, (value) => { progress.value = value })
    result.value = uploaded
    ElMessage.success('投稿成功，视频已生成 HLS 分片')
  } finally {
    uploading.value = false
  }
}

function reset() {
  videoFile.value = null
  coverFile.value = null
  frames.value = []
  selectedFrame.value = null
  extracting.value = false
  result.value = null
  progress.value = 0
  form.title = ''
  form.description = ''
}

onMounted(async () => {
  categories.value = await api.videos.categories()
})
</script>

<template>
  <section class="giri-container py-8">
    <div class="mb-8">
      <h1 class="text-2xl font-black flex items-center gap-3"><UploadCloud :size="30" class="text-giri-pink" />投稿上传</h1>
      <p class="giri-muted mt-1">上传视频后自动切 HLS；可从视频中截取 10 帧选封面，也可以自己上传封面图。</p>
    </div>

    <div class="grid md:grid-cols-[1fr_340px] gap-6">
      <div class="giri-card p-6">
        <el-steps :active="steps.findIndex(step => !step.done()) === -1 ? steps.length - 1 : steps.findIndex(step => !step.done())" finish-status="success" class="mb-8">
          <el-step v-for="step in steps" :key="step.label" :title="step.label" />
        </el-steps>

        <div class="grid sm:grid-cols-2 gap-4 mb-5">
          <label class="border-2 border-dashed border-giri-border rounded-lg p-6 cursor-pointer hover:border-giri-pink transition block">
            <Video :size="28" class="text-giri-pink mb-2" />
            <p class="font-bold">{{ videoFile?.name || '选择视频文件' }}</p>
            <p class="giri-muted mt-1">支持 mp4 / mov / webm，上传后自动切片</p>
            <input type="file" accept="video/*" class="hidden" @change="onVideoChange" />
          </label>
          <label class="border-2 border-dashed border-giri-border rounded-lg p-6 cursor-pointer hover:border-giri-pink transition block">
            <Image :size="28" class="text-giri-blue mb-2" />
            <p class="font-bold">{{ coverFile?.name || '选择封面图片' }}</p>
            <p class="giri-muted mt-1">推荐 16:9 横图，手动上传优先于截帧</p>
            <input ref="coverInput" type="file" accept="image/*" class="hidden" @change="onCoverChange" />
          </label>
        </div>

        <div class="border border-giri-border rounded-lg p-4 mb-5">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <p class="font-bold flex items-center gap-2"><WandSparkles :size="17" class="text-giri-pink" />自动获取封面</p>
              <p class="giri-muted text-sm mt-0.5">均匀截取最多 10 帧，点击其中一帧作为封面；也可以继续用上方手动上传。</p>
            </div>
            <button type="button" class="giri-btn-ghost !py-2" :disabled="!videoFile || extracting" @click="extractCovers">
              <Loader2 v-if="extracting" :size="16" class="animate-spin" />
              {{ extracting ? '正在截帧...' : frames.length ? '重新获取' : '自动获取封面' }}
            </button>
          </div>
          <div v-if="frames.length" class="grid grid-cols-3 sm:grid-cols-5 gap-2">
            <button v-for="frame in frames" :key="frame.url" type="button"
              class="relative aspect-video overflow-hidden rounded-lg border-2 transition"
              :class="selectedFrame?.url === frame.url ? 'border-giri-pink ring-2 ring-giri-pink/30' : 'border-transparent hover:border-giri-border'"
              @click="chooseFrame(frame)">
              <img :src="frame.url" :alt="`候选封面 ${frame.time} 秒`" class="w-full h-full object-cover" />
              <span class="absolute bottom-0 right-0 bg-black/70 text-white text-[10px] px-1.5 py-0.5">{{ frame.time }}s</span>
              <CheckCircle2 v-if="selectedFrame?.url === frame.url" :size="16" class="absolute left-1 top-1 text-giri-pink drop-shadow" />
            </button>
          </div>
          <p v-else class="giri-muted text-sm">{{ extracting ? '正在分析视频并抽取候选帧...' : '尚未获取候选帧；不选则使用默认封面。' }}</p>
        </div>

        <el-form :model="form" label-position="top" class="mb-4">
          <el-form-item label="视频标题"><el-input v-model="form.title" placeholder="给作品起一个吸引人的标题" /></el-form-item>
          <el-form-item label="分区">
            <el-select v-model="form.categoryId" class="w-full">
              <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="视频简介"><el-input v-model="form.description" type="textarea" :rows="3" placeholder="介绍一下你的作品..." /></el-form-item>
        </el-form>

        <div v-if="uploading || result" class="mb-4">
          <div class="flex items-center gap-2 mb-2 giri-muted">
            <Loader2 v-if="uploading" :size="16" class="animate-spin" />
            <CheckCircle2 v-else :size="16" class="text-green-500" />
            {{ result ? '切片完成，可在播放页查看' : `上传并切片中 ${progress}%` }}
          </div>
          <el-progress :percentage="result ? 100 : progress" :status="result ? 'success' : undefined" />
        </div>

        <div class="flex gap-3">
          <button type="button" class="giri-btn-primary" :disabled="uploading || extracting" @click="submit">上传并发布</button>
          <button type="button" class="giri-btn-ghost" @click="reset">重置</button>
          <button v-if="result" type="button" class="giri-btn-ghost" @click="router.push(`/video/${result.id}`)">查看视频</button>
        </div>
      </div>

      <aside class="space-y-5">
        <div class="giri-card p-5 text-sm text-giri-gray leading-7">
          <p class="font-bold text-giri-dark mb-2">上传说明</p>
          <p>1. 视频文件由 multiparty 接收，后端自动切 HLS 分片。</p>
          <p>2. “自动获取封面”用 FFmpeg 均匀截取最多 10 帧，选中帧会作为正式封面。</p>
          <p>3. 手动上传封面优先级最高；都不选则显示默认封面。</p>
        </div>
      </aside>
    </div>
  </section>
</template>
