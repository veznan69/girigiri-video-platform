<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  list: { type: Array, default: () => [] },
  currentTime: { type: Number, default: 0 },
  danmakuVisible: { type: Boolean, default: true },
  danmakuSettings: {
    type: Object,
    default: () => ({ opacity: 1, fontSize: 20, speed: 8, area: 'full' })
  },
  isFullscreen: { type: Boolean, default: false },
  isWide: { type: Boolean, default: false },
  playing: { type: Boolean, default: false },
  blockedKeywords: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:isFullscreen', 'update:isWide'])

const shellRef = ref(null)
const screenRef = ref(null)
const containerWidth = ref(800)
const trackCursor = ref(0)
const trackMap = new Map()
const DANMAKU_LIFE = 11
const TRACK_COUNT = 6
let resizeObserver = null

function trackFor(id) {
  if (!trackMap.has(id)) {
    trackMap.set(id, trackCursor.value % TRACK_COUNT)
    trackCursor.value += 1
  }
  return trackMap.get(id)
}

const visible = computed(() => {
  const area = props.danmakuSettings?.area || 'full'
  const blocked = props.blockedKeywords.filter(Boolean)
  return props.list
    .filter((item) => {
      if (blocked.some((word) => String(item.content || '').includes(word))) return false
      const time = Number(item.time_point) || 0
      if (time < props.currentTime - DANMAKU_LIFE || time > props.currentTime + 4) return false
      if (area === 'top') return item.mode === 'top'
      if (area === 'scroll') return item.mode !== 'top' && item.mode !== 'bottom'
      return true
    })
    .slice(-24)
    .map((item, index) => ({ ...item, _track: trackFor(item.id), _index: index }))
})

function styleFor(item) {
  const settings = props.danmakuSettings || {}
  const fontSize = Number(settings.fontSize) || 20
  const speed = Number(settings.speed) || 8
  const base = {
    color: item.color || '#FFFFFF',
    fontSize: `${fontSize}px`,
    opacity: Number(settings.opacity ?? 1)
  }
  if (item.mode === 'top') {
    return { ...base, top: `${8 + (item._track % 4) * 9}%`, left: '50%', transform: 'translateX(-50%)' }
  }
  if (item.mode === 'bottom') {
    return { ...base, bottom: '18%', left: '50%', transform: 'translateX(-50%)' }
  }
  const estimatedWidth = Math.max(80, String(item.content || '').length * fontSize * 0.95 + 32)
  return {
    ...base,
    left: '100%',
    top: `${8 + item._track * 13}%`,
    '--dm-distance': `${Math.ceil(containerWidth.value + estimatedWidth)}px`,
    '--dm-duration': `${speed}s`
  }
}

function onFullscreenChange() {
  emit('update:isFullscreen', document.fullscreenElement === shellRef.value)
}

async function toggleFullscreen() {
  if (document.fullscreenElement === shellRef.value) {
    await document.exitFullscreen()
    return
  }
  if (shellRef.value?.requestFullscreen) await shellRef.value.requestFullscreen()
}

function toggleWide() {
  emit('update:isWide', !props.isWide)
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
  if (screenRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      containerWidth.value = entries[0]?.contentRect?.width || containerWidth.value
    })
    resizeObserver.observe(screenRef.value)
  } else {
    containerWidth.value = screenRef.value?.clientWidth || containerWidth.value
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  resizeObserver?.disconnect()
})

defineExpose({ toggleFullscreen, toggleWide, shellRef })
</script>

<template>
  <div ref="shellRef" class="giri-player-shell relative" :class="{ 'is-wide': isWide }">
    <div ref="screenRef" class="relative w-full aspect-video overflow-hidden rounded-xl bg-black">
      <slot />

      <div v-if="danmakuVisible" class="dm-layer absolute inset-0 pointer-events-none overflow-hidden"
        :class="{ 'is-paused': !playing }">
        <div v-for="item in visible" :key="item.id"
          class="dm-item absolute whitespace-nowrap font-bold text-shadow"
          :class="item.mode === 'scroll' ? 'dm-scroll' : 'dm-center'"
          :style="styleFor(item)">
          {{ item.content }}
        </div>
      </div>

      <div class="absolute inset-x-0 bottom-0 pointer-events-none">
        <slot name="controls" :visible-count="visible.length" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.text-shadow { text-shadow: 0 1px 3px rgba(0, 0, 0, .9); }
.dm-center { pointer-events: none; }

.giri-player-shell.is-wide {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: #000;
  display: grid;
  place-items: center;
}
.giri-player-shell.is-wide .aspect-video {
  width: 100vw;
  height: 56.25vw;
  max-height: 100vh;
  border-radius: 0;
}
.giri-player-shell:fullscreen {
  width: 100vw;
  height: 100vh;
  display: grid;
  place-items: center;
  background: #000;
}
.giri-player-shell:fullscreen .aspect-video {
  width: 100vw;
  height: 100vh;
  max-height: none;
  border-radius: 0;
}
</style>
