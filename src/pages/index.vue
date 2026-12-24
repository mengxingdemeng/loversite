<script setup lang="ts">
import { quotes, siteConfig } from '~/config/site'

const runtime = useRuntimeConfig()
const base = String(runtime.app.baseURL || '/')
const asset = (path: string) => `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\//, '')}`

const { user, init } = useAuth()
const { listPublic } = useEntries()
const { listPhotos, resolvePhoto } = usePhotos()

const publicEntries = ref<any[]>([])
const publicPhotos = ref<any[]>([])
const quoteIndex = ref(0)
const now = ref(new Date())

const startDate = computed(() => {
  if (!siteConfig.togetherSince) return null
  const date = new Date(`${siteConfig.togetherSince}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
})

const days = computed(() => {
  if (!startDate.value) return null
  return Math.max(1, Math.floor((Date.now() - startDate.value.getTime()) / 86400000) + 1)
})

const hoursTogether = computed(() => {
  if (!startDate.value) return 0
  return Math.max(0, Math.floor((Date.now() - startDate.value.getTime()) / 3600000)).toLocaleString('zh-CN')
})

const nextAnniversary = computed(() => {
  if (!startDate.value) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const month = startDate.value.getMonth()
  const day = startDate.value.getDate()
  let next = new Date(today.getFullYear(), month, day)
  if (next.getTime() < today.getTime()) next = new Date(today.getFullYear() + 1, month, day)
  return {
    date: next.toLocaleDateString('zh-CN'),
    remaining: Math.max(0, Math.round((next.getTime() - today.getTime()) / 86400000)),
  }
})

const todayLabel = computed(() =>
  new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }),
)

function nextQuote() {
  quoteIndex.value = (quoteIndex.value + 1) % quotes.length
}

onMounted(async () => {
  init().catch(() => {})
  const entriesTask = listPublic(3).catch(() => [])
  const photosTask = listPhotos(12)
    .then(async (rows) => {
      const publicRows = rows.filter((photo) => photo.visibility === 'public').slice(0, 3)
      return Promise.all(
        publicRows.map(async (photo) => ({ ...photo, ...(await resolvePhoto(photo, null)) })),
      )
    })
    .catch(() => [])
  const [entries, photos] = await Promise.all([entriesTask, photosTask])
  publicEntries.value = entries
  publicPhotos.value = photos
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-5 pb-16 pt-5 sm:pt-8">
    <!-- Hero -->
    <section class="glass-panel relative overflow-hidden rounded-[30px] px-5 py-7 sm:px-9 sm:py-8">
      <div class="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-star/15 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-dusk/10 blur-3xl" />

      <div class="relative flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-white/40 sm:text-[11px]">
        <span>✦ 双星记 · 我们的情侣小站 · 两个人的手账</span>
        <span>{{ todayLabel }} · 第 {{ days ?? '—' }} 天</span>
      </div>

      <div class="relative mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:mt-10 sm:gap-6">
        <!-- 已秋 -->
        <div class="min-w-0 text-left">
          <div class="flex items-center gap-3">
            <img
              :src="asset(siteConfig.myAvatar)"
              :alt="siteConfig.myName"
              class="h-12 w-12 rounded-full border-2 border-star/70 object-cover shadow-lg sm:h-16 sm:w-16"
            />
            <div class="hidden sm:block">
              <p class="text-xs text-white/40">已秋视角</p>
              <p class="mt-1 text-sm text-white/60">慢慢来，反正我们在同一张桌子上。</p>
            </div>
          </div>
          <h1 class="mt-4 bg-gradient-to-br from-[#e5f2ff] via-[#a9c9f2] to-[#6d9ed8] bg-clip-text font-serif text-[clamp(2.5rem,8vw,5.4rem)] font-semibold leading-none tracking-wider text-transparent">
            {{ siteConfig.myName }}
          </h1>
          <p class="mt-3 text-xs leading-6 text-white/45 sm:hidden">慢慢来，反正我们在同一张桌子上。</p>
        </div>

        <!-- 中间计时 -->
        <div class="flex flex-col items-center text-center">
          <div class="flex h-11 w-11 items-center justify-center rounded-full border border-dusk/40 bg-dusk/15 text-lg text-dusk shadow-[0_0_28px_rgba(242,167,181,0.3)] sm:h-14 sm:w-14 sm:text-xl">
            ♥
          </div>
          <p class="mt-5 text-[10px] tracking-[0.25em] text-white/45 sm:text-xs">在一起的 第</p>
          <p class="font-serif text-[clamp(4rem,14vw,7.6rem)] font-semibold leading-none tracking-tight text-white drop-shadow-[0_8px_30px_rgba(143,184,222,0.25)]">
            {{ days ?? '—' }}
          </p>
          <p class="mt-1 text-xs tracking-[0.3em] text-white/55 sm:text-sm">天</p>
          <p v-if="startDate" class="mt-3 text-[10px] leading-5 text-white/40 sm:text-[11px]">
            始于 {{ siteConfig.togetherSince }}<br />
            此刻 · 已同行 {{ hoursTogether }} 小时
          </p>
          <p v-if="nextAnniversary" class="mt-2 text-[11px] text-amber/90">
            下一个纪念日还有 {{ nextAnniversary.remaining }} 天
          </p>
          <p v-else class="mt-2 text-[11px] text-white/35">纪念日待设置</p>
        </div>

        <!-- 忽晚 -->
        <div class="min-w-0 text-right">
          <div class="flex items-center justify-end gap-3">
            <div class="hidden sm:block">
              <p class="text-xs text-white/40">忽晚视角</p>
              <p class="mt-1 text-sm text-white/60">今天也要记得好好吃饭。</p>
            </div>
            <img
              :src="asset(siteConfig.herAvatar)"
              :alt="siteConfig.herName"
              class="h-12 w-12 rounded-full border-2 border-dusk/70 object-cover shadow-lg sm:h-16 sm:w-16"
            />
          </div>
          <h2 class="mt-4 bg-gradient-to-bl from-[#ffe6ef] via-[#f5b4c6] to-[#d77b99] bg-clip-text font-serif text-[clamp(2.5rem,8vw,5.4rem)] font-semibold leading-none tracking-wider text-transparent">
            {{ siteConfig.herName }}
          </h2>
          <p class="mt-3 text-xs leading-6 text-white/45 sm:hidden">今天也要记得好好吃饭。</p>
        </div>
      </div>

      <div class="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4 sm:mt-10">
        <div class="flex flex-wrap items-center gap-3 text-xs text-white/50">
          <span class="text-white/35">这个家的库存</span>
          <span class="h-3 w-px bg-white/15" />
          <span>{{ publicEntries.length }} 篇公开记录</span>
          <span>{{ publicPhotos.length }} 张照片</span>
          <span>{{ days ?? '—' }} 天</span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink to="/write" class="btn-primary !min-h-[40px] !px-5">写点什么</NuxtLink>
          <NuxtLink to="/diary" class="btn-ghost !min-h-[40px] !px-4">翻翻日记</NuxtLink>
          <NuxtLink v-if="!user" to="/login" class="text-xs text-white/40 underline-offset-4 hover:underline">先去登录</NuxtLink>
        </div>
      </div>
    </section>

    <!-- 今日签 -->
    <section class="glass-panel mt-4 flex flex-col gap-3 rounded-2xl px-5 py-4 sm:flex-row sm:items-center">
      <span class="tag-chip shrink-0">今日签</span>
      <p class="flex-1 font-serif text-lg leading-relaxed text-cream sm:text-xl">“{{ quotes[quoteIndex] }}”</p>
      <button
        class="self-start rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/50 transition hover:border-white/25 hover:text-white sm:self-auto"
        @click="nextQuote"
      >
        换一句 ↻
      </button>
    </section>

    <!-- Recent entries -->
    <section class="mt-10">
      <div class="flex items-end justify-between">
        <div>
          <p class="eyebrow">Recent notes</p>
          <h2 class="section-title mt-1">最近写下的</h2>
        </div>
        <NuxtLink to="/diary" class="text-sm text-white/45 hover:text-white">全部日记 →</NuxtLink>
      </div>

      <div v-if="publicEntries.length" class="mt-5 grid gap-4 sm:grid-cols-3">
        <article v-for="entry in publicEntries" :key="entry.id" class="paper-card !p-5">
          <div class="flex items-center justify-between text-[11px] uppercase tracking-widest text-white/35">
            <span>{{ entry.payload?.type || 'note' }}</span>
            <span>{{ new Date(entry.created_at).toLocaleDateString('zh-CN') }}</span>
          </div>
          <h3 class="mt-3 font-serif text-xl text-white">{{ entry.payload?.title || '未命名' }}</h3>
          <p class="mt-2 line-clamp-3 text-sm leading-6 text-white/55">{{ entry.payload?.body || '' }}</p>
        </article>
      </div>
      <div v-else class="paper-card mt-5 text-sm leading-7 text-white/45">
        还没有公开的文字。等主人登录后写下第一篇，这里就会亮起来啦。
      </div>
    </section>

    <!-- Photo wall preview -->
    <section class="mt-11">
      <div class="flex items-end justify-between">
        <div>
          <p class="eyebrow">Polaroid wall</p>
          <h2 class="section-title mt-1">拍立得墙</h2>
        </div>
        <NuxtLink to="/photos" class="text-sm text-white/45 hover:text-white">去相册看看 →</NuxtLink>
      </div>

      <div v-if="publicPhotos.length" class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <NuxtLink
          v-for="photo in publicPhotos"
          :key="photo.id"
          to="/photos"
          class="group rounded-[4px] border border-white/10 bg-cream p-2 pb-7 text-night-900 shadow-card"
        >
          <div class="aspect-square overflow-hidden rounded-[3px] bg-night-900/80">
            <img
              :src="photo.url"
              :alt="photo.caption || '我们的照片'"
              loading="lazy"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          </div>
          <p class="mt-2 truncate text-center font-hand text-sm text-night-900/80">{{ photo.caption || '未命名的一天' }}</p>
        </NuxtLink>
      </div>
      <div v-else class="paper-card mt-5 text-sm leading-7 text-white/45">
        拍立得墙还空着。登录后去相册贴第一张照片吧。
      </div>
    </section>

    <!-- Sections preview -->
    <section class="mt-11 grid gap-4 sm:grid-cols-3">
      <NuxtLink to="/diary" class="paper-card transition hover:-translate-y-0.5 hover:border-white/20">
        <p class="text-2xl">✎</p>
        <h3 class="mt-3 font-serif text-xl">日记与文章</h3>
        <p class="mt-2 text-sm leading-6 text-white/45">公开的、只给两个人的，都可以放在这里。</p>
      </NuxtLink>
      <NuxtLink to="/photos" class="paper-card transition hover:-translate-y-0.5 hover:border-white/20">
        <p class="text-2xl">▣</p>
        <h3 class="mt-3 font-serif text-xl">拍立得墙</h3>
        <p class="mt-2 text-sm leading-6 text-white/45">把合照贴成一面墙，记录普通日子里的光。</p>
      </NuxtLink>
      <NuxtLink to="/timeline" class="paper-card transition hover:-translate-y-0.5 hover:border-white/20">
        <p class="text-2xl">♡</p>
        <h3 class="mt-3 font-serif text-xl">我们的时间线</h3>
        <p class="mt-2 text-sm leading-6 text-white/45">纪念日、第一次、未来想做的事，慢慢补齐。</p>
      </NuxtLink>
    </section>
  </div>
</template>