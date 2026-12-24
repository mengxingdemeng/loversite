<script setup lang="ts">
import { decryptJson } from '~/lib/crypto'

const { user, init: initAuth } = useAuth()
const { isUnlocked, key } = useVault()
const { listMemberEntries, listPublic } = useEntries()

const mine = ref<any[]>([])
const publicEntries = ref<any[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    await initAuth()
    if (user.value) {
      const rows = await listMemberEntries(100)
      const resolved = await Promise.all(
        rows
          .filter((row: any) => row.visibility === 'private')
          .map(async (row: any) => {
            if (!key.value) return { ...row, payload: null, locked: true }
            try {
              const payload = await decryptJson<any>(row.ciphertext, row.iv, key.value)
              return { ...row, payload, locked: false }
            } catch {
              return { ...row, payload: null, locked: true }
            }
          }),
      )
      mine.value = resolved
    }
    publicEntries.value = await listPublic(20)
  } catch (err: any) {
    error.value = err?.message || '读取失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(isUnlocked, load)
</script>

<template>
  <div class="mx-auto max-w-4xl px-5 pb-16 pt-8 sm:pt-12">
    <div class="flex items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Diary</p>
        <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">日记与文章</h1>
      </div>
      <NuxtLink to="/write" class="btn-ghost !min-h-[38px] !px-4 !py-1.5 text-xs">写一篇</NuxtLink>
    </div>

    <p v-if="error" class="paper-card mt-6 text-sm text-dusk">{{ error }}</p>

    <section v-if="user" class="mt-8">
      <div class="flex items-center justify-between">
        <h2 class="section-title !text-xl">我们的私密记录</h2>
        <span class="text-xs text-white/35">{{ mine.length }} 篇</span>
      </div>

      <div v-if="loading" class="mt-4 text-sm text-white/40">读取中…</div>
      <div v-else-if="!mine.length" class="paper-card mt-4 text-sm leading-7 text-white/45">
        还没有私密记录。去写作台写下第一篇吧。
      </div>
      <div v-else class="mt-4 space-y-3">
        <article v-for="entry in mine" :key="entry.id" class="paper-card !p-5">
          <div class="flex flex-wrap items-center gap-2 text-[11px] text-white/35">
            <span class="rounded-full border border-white/10 px-2 py-0.5">{{ entry.payload?.type || 'note' }}</span>
            <span v-if="entry.visibility === 'public'" class="text-dusk">公开</span>
            <span v-else class="text-star">私密</span>
            <span>{{ new Date(entry.created_at).toLocaleDateString('zh-CN') }}</span>
          </div>
          <template v-if="entry.locked">
            <h3 class="mt-2 font-serif text-lg text-white/70">🔒 已加密的私密记录</h3>
            <p class="mt-1 text-sm text-white/35">去写作台解锁小站密钥后可以查看。</p>
          </template>
          <template v-else>
            <h3 class="mt-2 font-serif text-lg text-white">{{ entry.payload?.title || '未命名' }}</h3>
            <p class="mt-2 whitespace-pre-wrap text-sm leading-7 text-white/60">{{ entry.payload?.body || '' }}</p>
          </template>
        </article>
      </div>
    </section>

    <section class="mt-12">
      <h2 class="section-title !text-xl">公开的</h2>
      <div v-if="!publicEntries.length" class="paper-card mt-4 text-sm leading-7 text-white/45">
        暂时没有公开内容。
      </div>
      <div v-else class="mt-4 space-y-3">
        <article v-for="entry in publicEntries" :key="entry.id" class="paper-card !p-5">
          <div class="text-[11px] text-white/35">{{ entry.payload?.type || 'note' }} · {{ new Date(entry.created_at).toLocaleDateString('zh-CN') }}</div>
          <h3 class="mt-2 font-serif text-lg text-white">{{ entry.payload?.title || '未命名' }}</h3>
          <p class="mt-2 whitespace-pre-wrap text-sm leading-7 text-white/60">{{ entry.payload?.body || '' }}</p>
        </article>
      </div>
    </section>
  </div>
</template>