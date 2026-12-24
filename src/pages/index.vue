<script setup lang="ts">
import { quotes, siteConfig } from '~/config/site'

const { user, init } = useAuth()
const { listPublic } = useEntries()
const { listPhotos, resolvePhoto } = usePhotos()
const publicEntries = ref<any[]>([])
const publicPhotos = ref<any[]>([])
const quoteIndex = ref(0)
const perspective = ref<'qiu' | 'wan'>('qiu')

const greeting = computed(() =>
  perspective.value === 'qiu'
    ? `${siteConfig.herName}，今天也慢慢来。`
    : `${siteConfig.myName}，今天也记得吃饭。`,
)

const days = computed(() => {
  if (!siteConfig.togetherSince) return null
  const start = new Date(siteConfig.togetherSince)
  if (Number.isNaN(start.getTime())) return null
  return Math.max(1, Math.floor((Date.now() - start.getTime()) / 86400000) + 1)
})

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
  <div class="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:pt-14">
    <!-- Hero -->
    <section class="paper-card relative overflow-hidden !rounded-[28px] !p-6 sm:!p-10">
      <div class="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-star/15 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-dusk/10 blur-3xl" />

      <div class="relative grid gap-8 sm:grid-cols-[1.2fr_.8fr] sm:items-center">
        <div>
          <p class="eyebrow">A little place for two</p>
          <h1 class="mt-3 font-serif text-4xl font-semibold leading-tight tracking-wide text-white sm:text-6xl">
            {{ siteConfig.myName }}
            <span class="mx-1 text-dusk">&amp;</span>
            {{ siteConfig.herName }}
          </h1>
          <p class="mt-4 max-w-md text-sm leading-7 text-white/60 sm:text-base">
            {{ greeting }}
          </p>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <NuxtLink to="/write" class="btn-primary">写点什么</NuxtLink>
            <NuxtLink to="/diary" class="btn-ghost">翻翻日记</NuxtLink>
            <span v-if="user" class="text-xs text-white/35">已登录</span>
            <NuxtLink v-else to="/login" class="text-xs text-white/35 underline-offset-4 hover:underline">先去登录</NuxtLink>
          </div>
        </div>

        <div class="rounded-2xl border border-white/10 bg-night-900/60 p-5 text-center">
          <div class="mx-auto flex w-fit items-center rounded-full border border-white/10 bg-white/5 p-1 text-xs">
            <button
              class="rounded-full px-3 py-1.5 transition"
              :class="perspective === 'qiu' ? 'bg-dusk/20 text-dusk' : 'text-white/45'"
              @click="perspective = 'qiu'"
            >
              已秋视角
            </button>
            <button
              class="rounded-full px-3 py-1.5 transition"
              :class="perspective === 'wan' ? 'bg-star/20 text-star' : 'text-white/45'"
              @click="perspective = 'wan'"
            >
              忽晚视角
            </button>
          </div>
          <p class="mt-5 text-[11px] uppercase tracking-[0.25em] text-white/35">在一起</p>
          <p class="mt-1 font-serif text-5xl font-semibold text-cream">
            {{ days ?? '—' }}<span class="ml-1 text-base font-normal text-white/45">天</span>
          </p>
          <p class="mt-2 text-xs text-white/35">
            {{ days ? '每一页都算数' : '纪念日还没填进 site.ts 呀' }}
          </p>
        </div>
      </div>
    </section>

    <!-- Quote -->
    <section class="mt-6 grid gap-6 sm:grid-cols-[1.4fr_.6fr]">
      <div class="paper-card flex flex-col justify-between !p-6">
        <div>
          <p class="eyebrow">今日一句</p>
          <p class="mt-3 font-serif text-2xl leading-relaxed text-cream sm:text-3xl">
            “{{ quotes[quoteIndex] }}”
          </p>
        </div>
        <div class="mt-6 flex items-center gap-3">
          <button class="btn-ghost !min-h-[38px] !px-4 !py-1.5 text-xs" @click="nextQuote">换一句</button>
          <span class="text-xs text-white/25">第 {{ quoteIndex + 1 }} / {{ quotes.length }} 句</span>
        </div>
      </div>

      <div class="paper-card !p-6">
        <p class="eyebrow">最近想做的</p>
        <ul class="mt-4 space-y-3 text-sm text-white/65">
          <li class="flex gap-2"><span class="text-dusk">✦</span> 一起把时间线填满</li>
          <li class="flex gap-2"><span class="text-star">✦</span> 把合照洗成拍立得墙</li>
          <li class="flex gap-2"><span class="text-amber">✦</span> 写一封给未来的信</li>
          <li class="flex gap-2"><span class="text-violet">✦</span> 存下 100 件小事</li>
        </ul>
      </div>
    </section>

    <!-- Recent entries -->
    <section class="mt-12">
      <div class="flex items-end justify-between">
        <div>
          <p class="eyebrow">Recent notes</p>
          <h2 class="section-title mt-1">最近写下的</h2>
        </div>
        <NuxtLink to="/diary" class="text-sm text-white/45 hover:text-white">全部日记 →</NuxtLink>
      </div>

      <div v-if="publicEntries.length" class="mt-5 grid gap-4 sm:grid-cols-3">
        <article v-for="entry in publicEntries" :key="entry.id" class="paper-card !p-5">
          <p class="text-[11px] uppercase tracking-widest text-white/35">{{ entry.payload?.type || 'note' }}</p>
          <h3 class="mt-2 font-serif text-lg text-white">{{ entry.payload?.title || '未命名' }}</h3>
          <p class="mt-2 line-clamp-3 text-sm leading-6 text-white/55">{{ entry.payload?.body || '' }}</p>
          <p class="mt-4 text-[11px] text-white/30">{{ new Date(entry.created_at).toLocaleDateString('zh-CN') }}</p>
        </article>
      </div>
      <div v-else class="paper-card mt-5 text-sm leading-7 text-white/45">
        还没有公开的文字。等主人登录后写下第一篇，这里就会亮起来啦。
      </div>
    </section>

    <!-- Photo wall preview -->
    <section class="mt-12">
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
    <section class="mt-12 grid gap-4 sm:grid-cols-3">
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