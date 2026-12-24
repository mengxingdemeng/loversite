<script setup lang="ts">
import { siteConfig } from '~/config/site'

const route = useRoute()
const runtime = useRuntimeConfig()
const base = String(runtime.app.baseURL || '/')
const asset = (path: string) => `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\//, '')}`

const { user, init, signOut } = useAuth()
const { myName, herName } = siteConfig

onMounted(() => {
  init().catch(() => {})
})

const days = computed(() => {
  if (!siteConfig.togetherSince) return null
  const start = new Date(`${siteConfig.togetherSince}T00:00:00`)
  if (Number.isNaN(start.getTime())) return null
  return Math.max(1, Math.floor((Date.now() - start.getTime()) / 86400000) + 1)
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
  <div class="relative min-h-screen pb-24 sm:pb-0">
    <!-- 全站星河背景 -->
    <div class="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night-950">
      <img
        :src="asset('media/hero-night.webp')"
        alt=""
        fetchpriority="high"
        class="h-full w-full object-cover opacity-50"
      />
      <div class="absolute inset-0 bg-gradient-to-b from-night-950/55 via-night-950/78 to-night-950/95" />
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(143,184,222,0.12),transparent_55%)]" />
    </div>

    <!-- 顶部纪念日横幅 -->
    <div class="relative z-20 border-b border-white/5 bg-night-950/55 px-4 py-1.5 text-center text-[11px] tracking-[0.18em] text-white/65">
      <span v-if="days">✦ 今天是值得庆祝的日子 · 第 {{ days }} 天 ✦</span>
      <span v-else>✦ {{ myName }} &amp; {{ herName }} 的小站 ✦</span>
    </div>

    <header class="sticky top-0 z-30 border-b border-white/10 bg-night-950/80">
      <div class="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5">
        <NuxtLink to="/" class="flex items-center gap-3">
          <span class="relative flex h-10 w-[58px] shrink-0 items-center">
            <img
              :src="asset(siteConfig.myAvatar)"
              :alt="myName"
              class="h-10 w-10 rounded-full border-2 border-star/70 object-cover shadow-lg"
            />
            <img
              :src="asset(siteConfig.herAvatar)"
              :alt="herName"
              class="absolute left-[18px] h-10 w-10 rounded-full border-2 border-dusk/70 object-cover shadow-lg"
            />
          </span>
          <span class="leading-tight">
            <span class="block font-serif text-lg tracking-[0.14em] text-white">{{ myName }} · {{ herName }}</span>
            <span class="block text-[10px] uppercase tracking-[0.26em] text-white/35">Our little universe</span>
          </span>
        </NuxtLink>

        <nav class="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 sm:flex">
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="rounded-full px-4 py-2 text-sm transition"
            :class="
              isActive(item.to)
                ? 'bg-gradient-to-r from-dusk/25 to-star/25 text-white shadow-sm'
                : 'text-white/55 hover:text-white'
            "
          >
            {{ item.label }}
          </NuxtLink>
        </nav>

        <div class="flex items-center gap-2">
          <template v-if="user">
            <span class="hidden max-w-[160px] truncate text-xs text-white/35 md:inline">{{ user.email }}</span>
            <button
              class="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 transition hover:border-white/25 hover:text-white"
              @click="signOut"
            >
              退出
            </button>
          </template>
          <NuxtLink
            v-else
            to="/login"
            class="rounded-full border border-white/15 px-4 py-2 text-xs text-white/75 transition hover:border-white/30 hover:text-white"
          >
            登录
          </NuxtLink>
        </div>
      </div>
    </header>

    <main class="relative z-10">
      <slot />
    </main>

    <nav class="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night-950/95 pb-[env(safe-area-inset-bottom)] sm:hidden">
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