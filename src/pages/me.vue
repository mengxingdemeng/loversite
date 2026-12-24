<script setup lang="ts">
import { siteConfig } from '~/config/site'

const runtime = useRuntimeConfig()
const base = String(runtime.app.baseURL || '/')
const asset = (path: string) => `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\//, '')}`

const { user, init, signOut } = useAuth()
onMounted(() => init().catch(() => {}))
</script>

<template>
  <div class="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:pt-12">
    <p class="eyebrow">Us</p>
    <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">我们</h1>

    <div class="paper-card mt-6 !p-6">
      <div class="flex items-center gap-4">
        <div class="relative flex h-16 w-24 items-center">
          <img :src="asset(siteConfig.myAvatar)" :alt="siteConfig.myName" class="h-16 w-16 rounded-full border-2 border-star/70 object-cover" />
          <img :src="asset(siteConfig.herAvatar)" :alt="siteConfig.herName" class="absolute left-8 h-16 w-16 rounded-full border-2 border-dusk/70 object-cover" />
        </div>
        <div>
          <p class="font-serif text-xl text-white">{{ siteConfig.myName }} &amp; {{ siteConfig.herName }}</p>
          <p class="mt-1 text-sm text-white/40">两个人的小房间，慢慢往里添东西。</p>
        </div>
      </div>

      <div class="mt-6 grid gap-3 sm:grid-cols-2">
        <div class="rounded-xl border border-white/10 bg-night-900/50 p-4">
          <p class="text-xs text-white/35">在一起</p>
          <p class="mt-1 text-sm text-white/70">{{ siteConfig.togetherSince || '待设置' }}</p>
        </div>
        <div class="rounded-xl border border-white/10 bg-night-900/50 p-4">
          <p class="text-xs text-white/35">当前账号</p>
          <p class="mt-1 truncate text-sm text-white/70">{{ user?.email || '未登录' }}</p>
        </div>
      </div>

      <div class="mt-6 flex flex-wrap gap-3">
        <NuxtLink to="/write" class="btn-primary">写点什么</NuxtLink>
        <NuxtLink to="/photos" class="btn-ghost">拍立得墙</NuxtLink>
        <NuxtLink to="/timeline" class="btn-ghost">时间线</NuxtLink>
        <NuxtLink v-if="!user" to="/login" class="btn-ghost">登录</NuxtLink>
        <button v-else class="btn-ghost" @click="signOut">退出登录</button>
      </div>
    </div>
  </div>
</template>