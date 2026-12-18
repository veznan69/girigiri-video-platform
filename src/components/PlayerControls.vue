<script setup>
import { computed, ref } from 'vue'
import { Play, Pause, Volume2, VolumeX, Settings, Maximize, Minimize, Expand, Send, Palette, Eye, EyeOff } from 'lucide-vue-next'

const props = defineProps({
  playing: { type: Boolean, default: false },
  currentTime: { type: Number, default: 0 },
  duration: { type: Number, default: 0 },
  volume: { type: Number, default: 1 },
  muted: { type: Boolean, default: false },
  playbackRate: { type: Number, default: 1 },
  levels: { type: Array, default: () => [] },
  currentLevel: { type: Number, default: -1 },
  danmakuVisible: { type: Boolean, default: true },
  danmakuCount: { type: Number, default: 0 },
  danmakuSettings: {
    type: Object,
    default: () => ({ opacity: 1, fontSize: 20, speed: 8, area: 'full' })
  },
  isFullscreen: { type: Boolean, default: false },
  isWide: { type: Boolean, default: false }
})
const emit = defineEmits([
  'toggle-play', 'seek', 'update:volume', 'toggle-mute', 'update:playback-rate',
  'select-level', 'update:danmaku-visible', 'update:danmaku-settings',
  'toggle-fullscreen', 'toggle-wide', 'send'
])

const text = ref('')
const color = ref('#FFFFFF')
const mode = ref('scroll')
const settingsOpen = ref(false)

const progress = computed({
  get: () => props.currentTime || 0,
  set: (value) => emit('seek', Number(value))
})
const volumeValue = computed({
  get: () => props.volume ?? 1,
  set: (value) => emit('update:volume', Number(value))
})

function formatTime(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0))
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

function submitDanmaku() {
  if (!text.value.trim()) return
  emit('send', { content: text.value.trim(), color: color.value, mode: mode.value })
  text.value = ''
}

function patchSettings(key, value) {
  emit('update:danmaku-settings', { ...props.danmakuSettings, [key]: value })
}
</script>

<template>
  <div class="giri-player-controls pointer-events-auto px-4 pb-2.5 pt-8 text-white">
    <input class="giri-player-progress w-full" type="range" min="0" :max="duration || 0" step="0.1"
      :value="progress" :disabled="!duration" @input="emit('seek', Number($event.target.value))" />

    <div class="mt-1.5 flex items-center gap-2.5 text-xs">
      <button type="button" class="giri-player-icon" :title="playing ? '暂停' : '播放'" @click="emit('toggle-play')">
        <Pause v-if="playing" :size="17" /><Play v-else :size="17" />
      </button>
      <span class="tabular-nums whitespace-nowrap">{{ formatTime(currentTime) }} / {{ formatTime(duration) }}</span>

      <div class="relative flex min-w-0 flex-1 items-center gap-1.5">
        <input v-model="text" class="giri-player-input min-w-0 flex-1" maxlength="100"
          placeholder="发个友善的弹幕见证当下..." @keyup.enter="submitDanmaku" />
        <label class="giri-player-icon cursor-pointer" title="弹幕颜色">
          <Palette :size="15" />
          <input v-model="color" type="color" class="absolute h-0 w-0 opacity-0" />
        </label>
        <select v-model="mode" class="giri-player-select" title="弹幕模式">
          <option value="scroll">滚动</option>
          <option value="top">顶部</option>
          <option value="bottom">底部</option>
        </select>
        <button type="button" class="giri-player-send" @click="submitDanmaku"><Send :size="13" />发送</button>
      </div>

      <button type="button" class="giri-player-danmaku-toggle"
        :class="danmakuVisible ? 'is-on' : 'is-off'"
        :title="`${danmakuVisible ? '关闭弹幕' : '开启弹幕'}（当前 ${danmakuCount} 条）`"
        @click="emit('update:danmaku-visible', !danmakuVisible)">
        <Eye v-if="danmakuVisible" :size="15" />
        <EyeOff v-else :size="15" />
        <span>{{ danmakuVisible ? '弹幕已开' : '弹幕已关' }}</span>
      </button>

      <div class="relative">
        <button type="button" class="giri-player-icon" title="弹幕设置" @click="settingsOpen = !settingsOpen">
          <Settings :size="16" />
        </button>
        <div v-if="settingsOpen" class="giri-player-popover">
          <p class="mb-2 font-bold">弹幕设置</p>
          <label class="block">透明度
            <input type="range" min="0.2" max="1" step="0.1" :value="danmakuSettings.opacity"
              @input="patchSettings('opacity', Number($event.target.value))" />
          </label>
          <label class="block">字号
            <input type="range" min="14" max="30" step="1" :value="danmakuSettings.fontSize"
              @input="patchSettings('fontSize', Number($event.target.value))" />
          </label>
          <label class="block">速度
            <select :value="danmakuSettings.speed" @change="patchSettings('speed', Number($event.target.value))">
              <option :value="12">慢</option>
              <option :value="8">标准</option>
              <option :value="6">快</option>
            </select>
          </label>
          <label class="block">显示区域
            <select :value="danmakuSettings.area" @change="patchSettings('area', $event.target.value)">
              <option value="full">全屏</option>
              <option value="scroll">仅滚动</option>
              <option value="top">仅顶部</option>
            </select>
          </label>
        </div>
      </div>

      <select class="giri-player-select" title="画质"
        :value="String(currentLevel)"
        @change="emit('select-level', Number($event.target.value))">
        <option value="-1">自动</option>
        <option v-for="level in levels" :key="level.index" :value="String(level.index)">{{ level.label }}</option>
      </select>

      <select class="giri-player-select" title="倍速" :value="String(playbackRate)"
        @change="emit('update:playback-rate', Number($event.target.value))">
        <option value="0.5">0.5x</option>
        <option value="0.75">0.75x</option>
        <option value="1">1.0x</option>
        <option value="1.25">1.25x</option>
        <option value="1.5">1.5x</option>
        <option value="2">2.0x</option>
      </select>

      <button type="button" class="giri-player-icon" :title="muted ? '取消静音' : '静音'" @click="emit('toggle-mute')">
        <VolumeX v-if="muted || volume === 0" :size="16" />
        <Volume2 v-else :size="16" />
      </button>
      <input v-model="volumeValue" class="giri-player-volume" type="range" min="0" max="1" step="0.05" title="音量" />

      <button type="button" class="giri-player-icon" :title="isWide ? '退出宽屏' : '宽屏'" @click="emit('toggle-wide')">
        <Expand :size="16" />
      </button>
      <button type="button" class="giri-player-icon" :title="isFullscreen ? '退出全屏' : '全屏'" @click="emit('toggle-fullscreen')">
        <Minimize v-if="isFullscreen" :size="16" /><Maximize v-else :size="16" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.giri-player-controls {
  background: linear-gradient(to top, rgba(0, 0, 0, .88), rgba(0, 0, 0, .35) 60%, transparent);
}
.giri-player-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  border-radius: 6px;
  color: rgba(255, 255, 255, .9);
  transition: background .15s ease;
}
.giri-player-icon:hover { background: rgba(255, 255, 255, .18); }
.giri-player-danmaku-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  transition: background .15s ease, color .15s ease;
}
.giri-player-danmaku-toggle.is-on {
  background: rgba(251, 114, 153, .22);
  color: #ffd0dd;
  box-shadow: inset 0 0 0 1px rgba(251, 114, 153, .55);
}
.giri-player-danmaku-toggle.is-off {
  background: rgba(255, 255, 255, .12);
  color: rgba(255, 255, 255, .68);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .18);
}
.giri-player-danmaku-toggle:hover { background: rgba(255, 255, 255, .24); }
.giri-player-input,
.giri-player-select {
  height: 28px;
  border: 1px solid rgba(255, 255, 255, .25);
  border-radius: 999px;
  background: rgba(255, 255, 255, .14);
  color: #fff;
  outline: none;
  font-size: 12px;
}
.giri-player-input { padding: 0 12px; }
.giri-player-input::placeholder { color: rgba(255, 255, 255, .6); }
.giri-player-select { padding: 0 8px; }
.giri-player-select option { color: #111; }
.giri-player-send {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  background: #fb7299;
  font-size: 12px;
  white-space: nowrap;
}
.giri-player-popover {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  width: 190px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(20, 20, 20, .94);
  color: #fff;
  box-shadow: 0 8px 30px rgba(0, 0, 0, .4);
}
.giri-player-popover label { margin-top: 8px; font-size: 12px; }
.giri-player-popover input,
.giri-player-popover select { width: 100%; accent-color: #fb7299; color: #fff; }
.giri-player-popover select {
  height: 28px;
  padding: 0 6px;
  border: 1px solid rgba(255, 255, 255, .28);
  border-radius: 6px;
  background: rgba(255, 255, 255, .12);
  font-size: 12px;
}
.giri-player-popover select option { color: #111; background: #fff; }
.giri-player-progress,
.giri-player-volume { accent-color: #fb7299; cursor: pointer; }
.giri-player-progress { height: 4px; }
.giri-player-volume { width: 64px; height: 3px; }
</style>
