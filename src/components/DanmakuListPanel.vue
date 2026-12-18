<script setup>
import { computed, onMounted, ref } from 'vue'
import { ChevronDown, Plus, X } from 'lucide-vue-next'
import { api } from '../api'
import { useUserStore } from '../stores'

const userStore = useUserStore()
const STORAGE_KEY = 'giri-danmaku-blocks'

const props = defineProps({
  list: { type: Array, default: () => [] }
})
const emit = defineEmits(['seek', 'update:blockedKeywords'])

const open = ref(true)
const view = ref('list')
const date = ref('')
const keyword = ref('')
const blocked = ref([])

function applyBlocked(words) {
  blocked.value = Array.isArray(words) ? words.filter((item) => typeof item === 'string') : []
  emit('update:blockedKeywords', [...blocked.value])
}

function loadLocalBlocked() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    applyBlocked(Array.isArray(saved) ? saved : [])
  } catch {
    applyBlocked([])
  }
}

async function loadBlocked() {
  if (userStore.isLogin) {
    try {
      const data = await api.danmaku.blocks()
      applyBlocked(data?.list)
      return
    } catch {
      // 接口异常时回退到本地记录
    }
  }
  loadLocalBlocked()
}

async function addBlocked() {
  const value = keyword.value.trim()
  if (!value || blocked.value.includes(value)) return
  keyword.value = ''
  if (userStore.isLogin) {
    try {
      const data = await api.danmaku.addBlock(value)
      if (Array.isArray(data?.list)) {
        applyBlocked(data.list)
        return
      }
    } catch {
      // 落库失败回退本地
    }
  }
  applyBlocked([...blocked.value, value])
  localStorage.setItem(STORAGE_KEY, JSON.stringify(blocked.value))
}

async function removeBlocked(value) {
  if (userStore.isLogin) {
    try {
      const data = await api.danmaku.removeBlock(value)
      if (Array.isArray(data?.list)) {
        applyBlocked(data.list)
        return
      }
    } catch {
      // 接口异常回退本地
    }
  }
  applyBlocked(blocked.value.filter((item) => item !== value))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(blocked.value))
}

onMounted(loadBlocked)

const dates = computed(() => [...new Set(props.list
  .map((item) => String(item.created_at || '').slice(0, 10))
  .filter(Boolean))].sort().reverse())

const filtered = computed(() => props.list.filter((item) => {
  if (date.value && String(item.created_at || '').slice(0, 10) !== date.value) return false
  return !blocked.value.some((word) => String(item.content || '').includes(word))
}))

const timeline = computed(() => [...filtered.value].sort((a, b) => a.time_point - b.time_point))
const history = computed(() => [...filtered.value].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)))
const displayItems = computed(() => (view.value === 'history' ? history.value : timeline.value))

function fmt(value) {
  const n = Math.max(0, Number(value) || 0)
  const m = String(Math.floor(n / 60)).padStart(2, '0')
  const s = String(Math.floor(n % 60)).padStart(2, '0')
  return `${m}:${s}`
}

function fmtDate(value) {
  return String(value || '').slice(0, 16).replace('T', ' ')
}
</script>

<template>
  <div class="bg-white border border-giri-border rounded-lg overflow-hidden">
    <button type="button" class="w-full flex items-center justify-between px-4 py-3 font-semibold text-sm hover:bg-giri-light transition" @click="open = !open">
      <span>弹幕列表 · {{ filtered.length }}</span>
      <ChevronDown :size="16" class="transition" :class="open ? 'rotate-180' : ''" />
    </button>

    <div v-if="open" class="border-t border-giri-border">
      <div class="flex flex-wrap items-center gap-2 px-4 py-2.5 text-xs border-b border-giri-border">
        <button type="button" class="rounded-md px-2 py-1 transition"
          :class="view === 'list' ? 'bg-giri-pink text-white' : 'bg-giri-light text-giri-gray hover:text-giri-pink'"
          @click="view = 'list'">弹幕列表</button>
        <button type="button" class="rounded-md px-2 py-1 transition"
          :class="view === 'history' ? 'bg-giri-pink text-white' : 'bg-giri-light text-giri-gray hover:text-giri-pink'"
          @click="view = 'history'">历史弹幕</button>
        <input v-model="date" type="date" class="ml-auto rounded-md border border-giri-border px-2 py-1 text-xs text-giri-dark"
          :list="`dm-dates-${list.length}`" title="按发送日期筛选" />
        <datalist :id="`dm-dates-${list.length}`">
          <option v-for="item in dates" :key="item" :value="item"></option>
        </datalist>
        <button v-if="date" type="button" class="rounded-md px-2 py-1 text-giri-subtle hover:text-giri-pink" @click="date = ''">清除</button>
      </div>

      <div class="border-b border-giri-border px-4 py-2.5">
        <div class="flex items-center gap-2">
          <input v-model="keyword" type="text" maxlength="20" placeholder="输入屏蔽词后回车"
            class="min-w-0 flex-1 rounded-md border border-giri-border px-2 py-1 text-xs outline-none focus:border-giri-pink"
            @keyup.enter="addBlocked" />
          <button type="button" class="flex items-center gap-1 rounded-md bg-giri-light px-2 py-1 text-xs text-giri-gray hover:text-giri-pink"
            @click="addBlocked"><Plus :size="12" />添加</button>
        </div>
        <div v-if="blocked.length" class="mt-2 flex flex-wrap gap-1.5">
          <span v-for="word in blocked" :key="word"
            class="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2 py-0.5 text-[11px] text-giri-pink">
            {{ word }}
            <button type="button" class="hover:text-giri-deep" :title="`移除屏蔽词 ${word}`" @click="removeBlocked(word)">
              <X :size="11" />
            </button>
          </span>
        </div>
      </div>

      <div class="max-h-64 overflow-y-auto">
        <div v-if="!displayItems.length" class="text-center py-8 text-xs text-giri-subtle">没有符合条件的弹幕</div>
        <button v-for="item in displayItems" :key="item.id" type="button"
          class="w-full flex items-center gap-3 px-4 py-2 text-left text-xs hover:bg-giri-light transition" @click="emit('seek', item.time_point)">
          <span class="text-giri-pink font-mono shrink-0">{{ fmt(item.time_point) }}</span>
          <span class="min-w-0 flex-1 truncate" :style="{ color: item.color || '#61666D' }">{{ item.content }}</span>
          <span v-if="view === 'history'" class="shrink-0 text-[10px] text-giri-subtle">{{ fmtDate(item.created_at) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
