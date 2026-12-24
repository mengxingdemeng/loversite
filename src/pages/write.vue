<script setup lang="ts">
// 纯静态站点不在网页端直接写库，写作改走本地工作台。
</script>

<template>
  <div class="mx-auto max-w-2xl px-5 pb-16 pt-10">
    <div class="paper-card !p-7">
      <p class="eyebrow">Local studio</p>
      <h1 class="mt-2 font-serif text-3xl text-white">写作改到本地工作台</h1>
      <p class="mt-3 text-sm leading-7 text-white/55">
        现在站点是纯静态的，在线写作台不再直接连数据库。
        请运行本地工作台写日记、传照片，保存后会生成固定格式的 JSON 和图片文件，再 push 到 GitHub。
      </p>
      <div class="mt-6 flex flex-wrap gap-3">
        <NuxtLink to="/me" class="btn-primary">查看使用说明</NuxtLink>
        <NuxtLink to="/diary" class="btn-ghost">去看日记</NuxtLink>
      </div>
    </div>
  </div>
</template>