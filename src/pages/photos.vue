<script setup lang="ts">
import type { PhotoView } from '~/composables/usePhotos'

const { isUnlocked, key, unlock } = useVault()
const { listPhotos, resolvePhoto } = usePhotos()

const photos = ref<PhotoView[]>([])
const loading = ref(true)
const error = ref('')
const vaultPassphrase = ref('')
const vaultError = ref('')
const unlocking = ref(false)

const blobUrls: string[] = []
let runId = 0

function revokeBlobUrls() {
  for (const url of blobUrls) URL.revokeObjectURL(url)
  blobUrls.length = 0
}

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

async function loadPhotos() {
  const current = ++runId
  loading.value = true
  error.value = ''
  revokeBlobUrls()
  try {
    const rows = await listPhotos(200)
    const views = await Promise.all(
      rows.map(async (row) => {
        const resolved = await resolvePhoto(row, key.value)
        if (resolved.url.startsWith('blob:')) blobUrls.push(resolved.url)
        return { ...row, ...resolved } as PhotoView
      }),
    )
    if (current !== runId) return
    photos.value = views
  } catch (err: any) {
    if (current === runId) error.value = err?.message || '读取照片失败'
  } finally {
    if (current === runId) loading.value = false
  }
}

onMounted(loadPhotos)
watch(isUnlocked, loadPhotos)
onBeforeUnmount(() => {
  runId++
  revokeBlobUrls()
})
</script>

<template>
  <div class="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:pt-12">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Polaroid wall</p>
        <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">拍立得墙</h1>
        <p class="mt-2 text-sm leading-6 text-white/45">把普通日子里的合照，贴成一面属于我们的小墙。</p>
      </div>
      <NuxtLink to="/diary" class="text-sm text-white/45 hover:text-white">去看日记 →</NuxtLink>
    </div>

    <p v-if="error" class="paper-card mt-6 text-sm text-dusk">{{ error }}</p>

    <section v-if="!isUnlocked" class="paper-card mt-6 !p-5">
      <p class="text-sm text-white/70">私密照片也是加密静态文件，输入小站密钥后在浏览器里解密显示。</p>
      <div class="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          v-model="vaultPassphrase"
          type="password"
          name="vault-passphrase"
          class="input-dark flex-1"
          placeholder="输入小站密钥"
          autocomplete="new-password"
          @keyup.enter="handleUnlock"
        />
        <button type="button" class="btn-primary shrink-0" :disabled="unlocking" @click="handleUnlock">
          {{ unlocking ? '解锁中…' : '解锁' }}
        </button>
      </div>
      <p v-if="vaultError" class="mt-2 text-sm text-dusk">{{ vaultError }}</p>
    </section>

    <section class="mt-8">
      <div class="flex items-end justify-between">
        <h2 class="section-title !text-xl">我们的照片</h2>
        <span class="text-xs text-white/35">{{ photos.length }} 张 · 本地工作台添加</span>
      </div>

      <div v-if="loading" class="mt-4 text-sm text-white/40">照片读取中…</div>
      <div v-else-if="!photos.length" class="paper-card mt-4 text-sm leading-7 text-white/45">
        墙上还空空的。用本地工作台添加第一张照片，推上来吧。
      </div>
      <div v-else class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <figure
          v-for="photo in photos"
          :key="photo.id"
          class="group relative rounded-[4px] border border-white/10 bg-cream p-2 pb-8 text-night-900 shadow-card"
        >
          <div class="relative aspect-square overflow-hidden rounded-[3px] bg-night-900/80">
            <img
              v-if="photo.url"
              :src="photo.url"
              :alt="photo.caption || '我们的照片'"
              loading="lazy"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
            <div v-else class="grid h-full place-items-center p-3 text-center text-xs leading-5 text-white/50">
              🔒 解锁小站密钥后查看
            </div>
            <span
              v-if="photo.visibility === 'private'"
              class="absolute left-2 top-2 rounded-full bg-night-950/80 px-2 py-0.5 text-[10px] text-white/80"
            >
              私密
            </span>
          </div>
          <figcaption class="mt-2 truncate text-center font-hand text-sm text-night-900/80">
            {{ photo.caption || '未命名的一天' }}
          </figcaption>
        </figure>
      </div>
    </section>
  </div>
</template>