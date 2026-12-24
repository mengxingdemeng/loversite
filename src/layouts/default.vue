<script setup lang="ts">
import { siteConfig } from '~/config/site'

const route = useRoute()
const { user, init, signOut } = useAuth()
const { myName, herName } = siteConfig

onMounted(() => {
  init().catch(() => {})
})

const nav = [
  { to: '/', label: '首页' },
  { to: '/diary', label: '日记' },
  { to: '/photos', label: '相册' },
  { to: '/timeline', label: '时间线' },
]

function isActive(to: string) {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

const mobileNav = [
  { to: '/', label: '首页', icon: '✦' },
  { to: '/diary', label: '日记', icon: '✎' },
  { to: '/photos', label: '相册', icon: '▣' },
  { to: '/me', label: '我们', icon: '♡' },
]
</script>

<template>
  <div class="min-h-screen pb-24 sm:pb-0">
    <header class="sticky top-0 z-30 border-b border-white/5 bg-night-950/70 backdrop-blur-xl">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <NuxtLink to="/" class="flex items-center gap-2.5">
          <span class="grid h-9 w-9 place-items-center rounded-full border border-dusk/40 bg-dusk/10 text-dusk">♡</span>
          <span class="font-serif text-base tracking-[0.18em] text-white/90">{{ myName }} &amp; {{ herName }}</span>
        </NuxtLink>

        <nav class="hidden items-center gap-1 sm:flex">
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="rounded-full px-4 py-2 text-sm transition"
            :class="isActive(item.to) ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white'"
          >
            {{ item.label }}
          </NuxtLink>
          <template v-if="user">
            <button class="ml-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:text-white" @click="signOut">
              退出
            </button>
          </template>
          <NuxtLink v-else to="/login" class="btn-ghost ml-2 !min-h-[36px] !px-4 !py-1.5 text-xs">
            登录
          </NuxtLink>
        </nav>

        <NuxtLink v-if="!user" to="/login" class="text-xs text-white/60 sm:hidden">登录</NuxtLink>
      </div>
    </header>

    <main>
      <slot />
    </main>

    <nav class="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden">
      <div class="mx-auto grid max-w-md grid-cols-4">
        <NuxtLink
          v-for="item in mobileNav"
          :key="item.to"
          :to="item.to"
          class="flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] transition"
          :class="isActive(item.to) ? 'text-dusk' : 'text-white/45'"
        >
          <span class="text-lg leading-none">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>