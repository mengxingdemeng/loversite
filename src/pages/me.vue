<script setup lang="ts">
import { siteConfig } from '~/config/site'

const runtime = useRuntimeConfig()
const base = String(runtime.app.baseURL || '/')
const asset = (path: string) => `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\//, '')}`

const days = computed(() => {
  if (!siteConfig.togetherSince) return null
  const start = new Date(`${siteConfig.togetherSince}T00:00:00`)
  if (Number.isNaN(start.getTime())) return null
  return Math.max(1, Math.floor((Date.now() - start.getTime()) / 86400000) + 1)
})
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

      <div class="mt-6 grid gap-3 sm:grid-cols-3">
        <div class="rounded-xl border border-white/10 bg-night-900/50 p-4">
          <p class="text-xs text-white/35">在一起</p>
          <p class="mt-1 text-sm text-white/70">{{ siteConfig.togetherSince || '待设置' }}</p>
        </div>
        <div class="rounded-xl border border-white/10 bg-night-900/50 p-4">
          <p class="text-xs text-white/35">已经一起走过</p>
          <p class="mt-1 text-sm text-white/70">{{ days ?? '—' }} 天</p>
        </div>
        <div class="rounded-xl border border-white/10 bg-night-900/50 p-4">
          <p class="text-xs text-white/35">站点模式</p>
          <p class="mt-1 text-sm text-white/70">纯静态 GitHub Pages</p>
        </div>
      </div>

      <div class="mt-6 flex flex-wrap gap-3">
        <NuxtLink to="/diary" class="btn-primary">去看日记</NuxtLink>
        <NuxtLink to="/photos" class="btn-ghost">拍立得墙</NuxtLink>
        <NuxtLink to="/timeline" class="btn-ghost">时间线</NuxtLink>
      </div>
    </div>

    <section id="studio" class="paper-card mt-6 !p-6">
      <p class="eyebrow">Local studio</p>
      <h2 class="mt-1 font-serif text-xl text-white">本地工作台怎么用</h2>
      <p class="mt-3 text-sm leading-7 text-white/55">
        小站现在是纯静态的：网页只读 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">src/content/entries.json</code>
        和 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">src/content/photos.json</code>，不再请求 Supabase。
        写日记、加照片用本地工作台，保存后文件直接落到项目里，再 push 到 GitHub 就行。
      </p>

      <div class="mt-4 rounded-xl border border-white/10 bg-night-950/60 p-4 text-sm leading-7 text-white/60">
        <p>1. 在项目目录运行：<code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">npm run studio</code></p>
        <p>2. 浏览器打开它输出的本地地址（默认 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">http://localhost:4173</code>）</p>
        <p>3. 写文字、传照片，点击保存，文件会写入 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">src/content</code> 和 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">src/public/media</code></p>
        <p>4. 检查后提交推送：<code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">git add -A &amp;&amp; git commit -m "update content" &amp;&amp; git push</code></p>
      </div>

      <p class="mt-4 text-xs leading-6 text-white/35">
        私密内容会先在本地浏览器里用“小站密钥”加密，仓库里只存密文；网页端输入同一个密钥即可解密查看。
      </p>
    </section>
  </div>
</template>