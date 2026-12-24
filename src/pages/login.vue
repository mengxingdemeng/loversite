<script setup lang="ts">
// 纯静态站点不再需要账号登录；保留此路由用于兼容旧链接。
</script>

<template>
  <div class="mx-auto flex min-h-[70vh] max-w-xl items-center px-5 py-10">
    <div class="paper-card w-full !p-7">
      <p class="eyebrow">Static site</p>
      <h1 class="mt-2 font-serif text-3xl text-white">现在不需要登录啦</h1>
      <p class="mt-3 text-sm leading-7 text-white/55">
        小站已经改成纯 GitHub Pages 静态站，公开内容直接随页面加载，不再连接 Supabase。
        私密内容用“小站密钥”在浏览器端解锁；写作和照片上传请使用本地工作台。
      </p>
      <div class="mt-6 flex flex-wrap gap-3">
        <NuxtLink to="/" class="btn-primary">回首页</NuxtLink>
        <NuxtLink to="/me" class="btn-ghost">看本地工作台说明</NuxtLink>
      </div>
    </div>
  </div>
</template>