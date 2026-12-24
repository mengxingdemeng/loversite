<script setup lang="ts">
import type { StaticEntry } from '~/composables/useEntries'
import { decryptJson } from '~/lib/crypto'

const { isUnlocked, key, unlock } = useVault()
const { listAll } = useEntries()

const privateEntries = ref<any[]>([])
const publicEntries = ref<any[]>([])
const loading = ref(true)
const error = ref('')
const vaultPassphrase = ref('')
const vaultError = ref('')
const unlocking = ref(false)

async function handleUnlock() {
  vaultError.value = ''
  if (!vaultPassphrase.value) {
    vaultError.value = '请输入小站密钥'
    return
  }
  unlocking.value = true
  try {
    await unlock(vaultPassphrase.value)
    vaultPassphrase.value = ''
  } catch (err: any) {
    vaultError.value = err?.message || '解锁失败，请检查小站密钥'
  } finally {
    unlocking.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const rows = (await listAll(200)) as StaticEntry[]
    const resolved = await Promise.all(
      rows.map(async (row) => {
        if (row.visibility === 'public') {
          return {
            ...row,
            payload: {
              type: row.type || 'diary',
              title: row.title || '未命名',
              body: row.body || '',
              tags: [],
            },
            locked: false,
          }
        }
        if (!key.value) return { ...row, payload: null, locked: true }
        try {
          const payload = await decryptJson<any>(row.ciphertext || '', row.iv || '', key.value)
          return { ...row, payload, locked: false }
        } catch {
          return { ...row, payload: null, locked: true }
        }
      }),
    )
    privateEntries.value = resolved.filter((entry) => entry.visibility === 'private')
    publicEntries.value = resolved.filter((entry) => entry.visibility === 'public')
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
    <div class="flex items-end justify-between">
      <div>
        <p class="eyebrow">Diary</p>
        <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">日记与文章</h1>
      </div>
      <NuxtLink to="/me" class="btn-ghost !min-h-[38px] !px-4 !py-1.5 text-xs">本地工作台说明</NuxtLink>
    </div>

    <p v-if="error" class="paper-card mt-6 text-sm text-dusk">{{ error }}</p>

    <section v-if="!isUnlocked" class="paper-card mt-6 !p-5">
      <p class="text-sm text-white/70">私密记录是加密后放在静态文件里的，输入你们的小站密钥就能在浏览器里解开。</p>
      <div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          v-model="vaultPassphrase"
          type="password"
          name="vault-passphrase"
          class="input-dark flex-1"
          placeholder="输入小站密钥解锁私密内容"
          autocomplete="new-password"
          @keyup.enter="handleUnlock"
        />
        <button class="btn-primary shrink-0" :disabled="unlocking" @click="handleUnlock">
          {{ unlocking ? '解锁中…' : '解锁' }}
        </button>
      </div>
      <p v-if="vaultError" class="mt-2 text-sm text-dusk">{{ vaultError }}</p>
    </section>

    <section class="mt-8">
      <div class="flex items-center justify-between">
        <h2 class="section-title !text-xl">我们的私密记录</h2>
        <span class="text-xs text-white/35">{{ privateEntries.length }} 篇</span>
      </div>

      <div v-if="loading" class="mt-4 text-sm text-white/40">读取中…</div>
      <div v-else-if="!privateEntries.length" class="paper-card mt-4 text-sm leading-7 text-white/45">
        还没有私密记录。用本地工作台写下第一篇，导出后推上来吧。
      </div>
      <div v-else class="mt-4 space-y-3">
        <article v-for="entry in privateEntries" :key="entry.id" class="paper-card !p-5">
          <div class="flex flex-wrap items-center gap-2 text-[11px] text-white/35">
            <span class="rounded-full border border-white/10 px-2 py-0.5">{{ entry.payload?.type || 'note' }}</span>
            <span class="text-star">私密</span>
            <span>{{ new Date(entry.createdAt).toLocaleDateString('zh-CN') }}</span>
            <span v-if="entry.author">{{ entry.author }}</span>
          </div>
          <template v-if="entry.locked">
            <h3 class="mt-2 font-serif text-lg text-white/70">🔒 已加密的私密记录</h3>
            <p class="mt-1 text-sm text-white/35">输入小站密钥后可以查看。</p>
          </template>
          <template v-else>
            <h3 class="mt-2 font-serif text-lg text-white">{{ entry.payload?.title || '未命名' }}</h3>
            <MarkdownContent class="mt-2" :content="entry.payload?.body || ''" />
          </template>
        </article>
      </div>
    </section>

    <section class="mt-12">
      <div class="flex items-center justify-between">
        <h2 class="section-title !text-xl">公开的</h2>
        <span class="text-xs text-white/35">{{ publicEntries.length }} 篇</span>
      </div>
      <div v-if="!publicEntries.length" class="paper-card mt-4 text-sm leading-7 text-white/45">
        暂时没有公开内容。
      </div>
      <div v-else class="mt-4 space-y-3">
        <article v-for="entry in publicEntries" :key="entry.id" class="paper-card !p-5">
          <div class="flex flex-wrap items-center gap-2 text-[11px] text-white/35">
            <span class="rounded-full border border-white/10 px-2 py-0.5">{{ entry.payload?.type || 'note' }}</span>
            <span>{{ new Date(entry.createdAt).toLocaleDateString('zh-CN') }}</span>
            <span v-if="entry.author">{{ entry.author }}</span>
          </div>
          <h3 class="mt-2 font-serif text-lg text-white">{{ entry.payload?.title || '未命名' }}</h3>
          <MarkdownContent class="mt-2" :content="entry.payload?.body || ''" />
        </article>
      </div>
    </section>
  </div>
</template>