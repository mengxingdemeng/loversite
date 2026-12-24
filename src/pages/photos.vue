<script setup lang="ts">
import type { ImageVisibility } from '~/composables/useImages'
import type { PhotoView } from '~/composables/usePhotos'

const { user, init: initAuth } = useAuth()
const { isUnlocked, key, unlock } = useVault()
const { listPhotos, addPhoto, deletePhoto, resolvePhoto } = usePhotos()

const photos = ref<PhotoView[]>([])
const loading = ref(true)
const error = ref('')
const success = ref('')
const uploading = ref(false)
const visibility = ref<ImageVisibility>('private')
const caption = ref('')
const selectedFiles = ref<File[]>([])
const fileInput = ref<HTMLInputElement | null>(null)

const vaultPassphrase = ref('')
const vaultError = ref('')
const unlocking = ref(false)

const blobUrls: string[] = []
let runId = 0

function revokeBlobUrls() {
  for (const url of blobUrls) URL.revokeObjectURL(url)
  blobUrls.length = 0
}

function friendlyError(err: any): string {
  const message = err?.message || '操作失败'
  if (/photos|schema cache|Could not find the table/i.test(message)) {
    return '还没执行照片表迁移：请先在 Supabase SQL Editor 运行 supabase/migrations/002_photos.sql'
  }
  return message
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
    const rows = await listPhotos(100)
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
    if (current === runId) error.value = friendlyError(err)
  } finally {
    if (current === runId) loading.value = false
  }
}

function onFilesChange(event: Event) {
  const input = event.target as HTMLInputElement
  selectedFiles.value = Array.from(input.files || [])
}

async function uploadSelected() {
  error.value = ''
  success.value = ''
  if (!user.value) {
    error.value = '请先登录'
    return
  }
  if (!selectedFiles.value.length) {
    error.value = '先选几张照片吧'
    return
  }
  if (visibility.value === 'private' && !key.value) {
    error.value = '私密照片需要先解锁小站密钥'
    return
  }
  uploading.value = true
  try {
    for (const file of selectedFiles.value) {
      await addPhoto(file, visibility.value, caption.value, key.value)
    }
    success.value = `已上传 ${selectedFiles.value.length} 张照片`
    caption.value = ''
    selectedFiles.value = []
    if (fileInput.value) fileInput.value.value = ''
    await loadPhotos()
  } catch (err: any) {
    error.value = friendlyError(err)
  } finally {
    uploading.value = false
  }
}

async function removePhoto(photo: PhotoView) {
  if (!window.confirm('确定要删除这张照片吗？')) return
  error.value = ''
  try {
    await deletePhoto(photo)
    await loadPhotos()
  } catch (err: any) {
    error.value = friendlyError(err)
  }
}

onMounted(async () => {
  await initAuth().catch(() => {})
  await loadPhotos()
})
watch(isUnlocked, () => loadPhotos())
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
    <p v-if="success" class="paper-card mt-6 text-sm text-star">{{ success }}</p>

    <!-- 上传区 -->
    <section v-if="user" class="paper-card mt-6 !p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-serif text-xl text-white">添加一张照片</h2>
        <div class="flex rounded-full border border-white/10 bg-white/5 p-1 text-xs">
          <button
            type="button"
            class="rounded-full px-3 py-1.5 transition"
            :class="visibility === 'private' ? 'bg-star/20 text-star' : 'text-white/45'"
            @click="visibility = 'private'"
          >
            仅我们可见
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1.5 transition"
            :class="visibility === 'public' ? 'bg-dusk/20 text-dusk' : 'text-white/45'"
            @click="visibility = 'public'"
          >
            公开
          </button>
        </div>
      </div>

      <div v-if="visibility === 'private' && !isUnlocked" class="mt-4 rounded-xl border border-white/10 bg-night-900/50 p-4">
        <p class="text-sm text-white/60">私密照片会先在浏览器端加密再上传，先输入小站密钥吧。</p>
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
      </div>

      <div class="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label class="mb-1.5 block text-xs text-white/45">选择照片</label>
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            multiple
            class="block w-full cursor-pointer rounded-xl border border-white/10 bg-night-900/70 px-3 py-2.5 text-sm text-white/60 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-xs file:text-white/80"
            @change="onFilesChange"
          />
        </div>
        <div>
          <label class="mb-1.5 block text-xs text-white/45">配一句说明</label>
          <input v-model="caption" class="input-dark" placeholder="比如：冬天的第一碗面" />
        </div>
        <button class="btn-primary" :disabled="uploading" @click="uploadSelected">
          {{ uploading ? '上传中…' : '贴上去' }}
        </button>
      </div>
      <p class="mt-2 text-xs text-white/30">
        最多 20MB/张，浏览器会自动压缩；私密照片上传的是加密后的文件，服务器看不到原图。
      </p>
    </section>

    <section v-else class="paper-card mt-6 !p-6 text-sm leading-7 text-white/55">
      登录后可以上传照片呀。
      <NuxtLink to="/login" class="text-dusk underline underline-offset-4">去登录</NuxtLink>
    </section>

    <!-- 照片墙 -->
    <section class="mt-10">
      <div class="flex items-end justify-between">
        <h2 class="section-title !text-xl">我们的照片</h2>
        <span class="text-xs text-white/35">{{ photos.length }} 张</span>
      </div>

      <div v-if="loading" class="mt-4 text-sm text-white/40">照片读取中…</div>
      <div v-else-if="!photos.length" class="paper-card mt-4 text-sm leading-7 text-white/45">
        墙上还空空的。上传第一张照片，让它亮起来吧。
      </div>
      <div v-else class="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <figure
          v-for="photo in photos"
          :key="photo.id"
          class="group relative rounded-[4px] border border-white/10 bg-cream p-2 pb-9 text-night-900 shadow-card"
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
              class="absolute left-2 top-2 rounded-full bg-night-950/70 px-2 py-0.5 text-[10px] text-white/80 backdrop-blur"
            >
              私密
            </span>
          </div>
          <figcaption class="mt-2 truncate text-center font-hand text-sm text-night-900/80">
            {{ photo.caption || '未命名的一天' }}
          </figcaption>
          <button
            v-if="user && photo.author_id === user.id"
            type="button"
            class="absolute bottom-1.5 right-2 text-[11px] text-night-900/35 transition hover:text-red-600"
            @click="removePhoto(photo)"
          >
            删除
          </button>
        </figure>
      </div>
    </section>
  </div>
</template>