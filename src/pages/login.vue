<script setup lang="ts">
const { user, init, signIn, signOut } = useAuth()
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

onMounted(() => {
  init().catch(() => {})
})

async function submit() {
  error.value = ''
  if (!email.value || !password.value) {
    error.value = '请填写邮箱和密码'
    return
  }
  busy.value = true
  try {
    await signIn(email.value, password.value)
    await navigateTo('/write')
  } catch (err: any) {
    error.value = err?.message || '登录失败，请检查邮箱和密码'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex min-h-[70vh] max-w-md items-center px-5 py-10">
    <div class="paper-card w-full !p-7">
      <p class="eyebrow">Welcome back</p>
      <h1 class="mt-2 font-serif text-3xl text-white">回到小站</h1>
      <p class="mt-2 text-sm leading-6 text-white/45">只有被邀请的两个账号可以登录。</p>

      <div v-if="user" class="mt-6 space-y-4">
        <p class="text-sm text-white/70">已经登录：{{ user.email }}</p>
        <div class="flex gap-3">
          <NuxtLink to="/write" class="btn-primary">去写作</NuxtLink>
          <button class="btn-ghost" @click="signOut">退出登录</button>
        </div>
      </div>

      <form v-else class="mt-6 space-y-4" @submit.prevent="submit">
        <div>
          <label class="mb-1.5 block text-xs text-white/45">邮箱</label>
          <input v-model="email" type="email" class="input-dark" placeholder="you@example.com" autocomplete="email" />
        </div>
        <div>
          <label class="mb-1.5 block text-xs text-white/45">密码</label>
          <input v-model="password" type="password" class="input-dark" placeholder="••••••••" autocomplete="current-password" />
        </div>
        <p v-if="error" class="text-sm text-dusk">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="busy">
          {{ busy ? '登录中…' : '登录' }}
        </button>
      </form>

      <p class="mt-5 text-center text-xs leading-5 text-white/25">
        忘记密码的话，去 Supabase → Authentication → Users 里重置。
      </p>
    </div>
  </div>
</template>