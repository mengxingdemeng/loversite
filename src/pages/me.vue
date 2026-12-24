<script setup lang="ts">
import { siteConfig } from '~/config/site'

const { user, init, signOut } = useAuth()
onMounted(() => init().catch(() => {}))
</script>

<template>
  <div class="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:pt-12">
    <p class="eyebrow">Us</p>
    <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">我们</h1>

    <div class="paper-card mt-6 !p-6">
      <div class="flex items-center gap-4">
        <div class="grid h-16 w-16 place-items-center rounded-full border border-dusk/30 bg-dusk/10 text-2xl">♡</div>
        <div>
          <p class="font-serif text-xl text-white">{{ siteConfig.myName }} &amp; {{ siteConfig.herName }}</p>
          <p class="mt-1 text-sm text-white/40">头像和纪念日设置页还在做，先把合照准备好呀。</p>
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