<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Mail, Sparkles, ArrowRight } from 'lucide-vue-next'
import { useUserStore } from '../stores'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const mode = ref('login')
const loading = ref(false)
const formRef = ref()

const form = reactive({ username: '', password: '', email: '', confirm: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }, { min: 2, message: '至少 2 位', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }, { min: 6, message: '至少 6 位', trigger: 'blur' }],
  email: [{ required: true, type: 'email', message: '请输入有效邮箱', trigger: 'blur' }]
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (mode.value === 'register' && form.password !== form.confirm) {
    ElMessage.error('两次输入的密码不一致')
    return
  }
  loading.value = true
  try {
    const payload = mode.value === 'login'
      ? { username: form.username, password: form.password }
      : { username: form.username, password: form.password, email: form.email }
    await (mode.value === 'login' ? store.login(payload) : store.register(payload))
    ElMessage.success(mode.value === 'login' ? '欢迎回来！' : '注册成功！')
    router.push(route.query.redirect || '/')
  } finally {
    loading.value = false
  }
}

function switchMode(value) {
  mode.value = value
  formRef.value?.clearValidate()
}
</script>

<template>
  <section class="max-w-[1080px] mx-auto px-5 py-14">
    <div class="giri-card overflow-hidden grid md:grid-cols-2 shadow-float">
      <div class="hero-gradient text-white p-10 hidden md:flex flex-col justify-between">
        <div>
          <div class="flex items-center gap-3 text-3xl font-black mb-6"><Sparkles :size="34" />girigiri</div>
          <h2 class="text-3xl font-bold mb-4">和有趣的人，<br />看见更大的世界</h2>
          <p class="opacity-90 leading-7">登录后你可以发送弹幕、参与评论、收藏喜欢的视频，还能投稿上传自己的作品。</p>
        </div>
        <p class="text-xs opacity-70">内容积极健康 · 社区友好交流 · 创作值得被看见</p>
      </div>

      <div class="p-8 md:p-10">
        <div class="flex mb-8 border-b border-giri-border">
          <button v-for="item in [{v:'login',t:'登录'},{v:'register',t:'注册'}]" :key="item.v" type="button"
            class="flex-1 pb-3 font-bold transition" :class="mode === item.v ? 'text-giri-pink border-b-2 border-giri-pink' : 'text-giri-gray'"
            @click="switchMode(item.v)">{{ item.t }}</button>
        </div>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" size="large" :prefix-icon="User" />
          </el-form-item>
          <el-form-item v-if="mode === 'register'" label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱" size="large" :prefix-icon="Mail" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input v-model="form.password" type="password" show-password placeholder="请输入密码" size="large" :prefix-icon="Lock" />
          </el-form-item>
          <el-form-item v-if="mode === 'register'" label="确认密码" prop="confirm">
            <el-input v-model="form.confirm" type="password" show-password placeholder="请再次输入密码" size="large" :prefix-icon="Lock" />
          </el-form-item>
          <el-button type="primary" class="w-full !h-11 !rounded-xl !bg-giri-pink !border-giri-pink" :loading="loading" @click="submit">
            立即{{ mode === 'login' ? '登录' : '注册' }} <ArrowRight :size="16" class="ml-1" />
          </el-button>
        </el-form>

        <p class="text-center text-xs text-giri-gray mt-6">
          演示账号：admin / admin123（管理员） · demo / demo123（用户）
        </p>
      </div>
    </div>
  </section>
</template>
