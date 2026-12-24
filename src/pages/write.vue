<script setup lang="ts">
import type { EntryType, Visibility } from '~/composables/useEntries'

const { user, init: initAuth } = useAuth()
const { isUnlocked, unlock } = useVault()
const { saveEntry } = useEntries()

const title = ref('')
const body = ref('')
const type = ref<EntryType>('diary')
const visibility = ref<Visibility>('private')
const passphrase = ref('')
const busy = ref(false)
const message = ref('')
const error = ref('')

const typeOptions: { value: EntryType; label: string }[] = [
  { value: 'diary', label: '日记' },
  { value: 'article', label: '文章' },
  { value: 'thought', label: '想法' },
]

onMounted(async () => {
  await initAuth().catch(() => {})
})

async function handleUnlock() {
  error.value = ''
  if (!passphrase.value) {
    error.value = '请输入小站密钥'
    return
  }
  try {
    await unlock(passphrase.value)
    message.value = '密钥已解锁，本次会话有效'
    passphrase.value = ''
  } catch (err: any) {
    error.value = err?.message || '解锁失败，请检查小站密钥'
  }
}

async function submit() {
  error.value = ''
  message.value = ''
  if (!user.value) {
    error.value = '请先登录'
    return
  }
  if (!title.value.trim() && !body.value.trim()) {
    error.value = '至少写个标题或正文吧'
    return
  }
  if (visibility.value === 'private' && !isUnlocked.value) {
    error.value = '私密内容需要先输入小站密钥解锁'
    return
  }
  busy.value = true
  try {
    await saveEntry({
      type: type.value,
      title: title.value,
      body: body.value,
      visibility: visibility.value,
    })
    message.value = visibility.value === 'public' ? '已公开发布' : '已加密保存到私密日记'
    title.value = ''
    body.value = ''
  } catch (err: any) {
    error.value = err?.message || '保存失败'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:pt-12">
    <div class="flex items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Write</p>
        <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">写作台</h1>
      </div>
      <NuxtLink to="/diary" class="text-sm text-white/45 hover:text-white">我的日记 →</NuxtLink>
    </div>

    <div v-if="!user" class="paper-card mt-6 text-sm leading-7 text-white/60">
      还没有登录。先去 <NuxtLink to="/login" class="text-dusk underline underline-offset-4">登录页</NuxtLink> 登录吧。
    </div>

    <template v-else>
      <div class="mt-6 grid gap-4 sm:grid-cols-2">
        <div class="paper-card !p-5 sm:col-span-2">
          <label class="mb-1.5 block text-xs text-white/45">标题</label>
          <input v-model="title" class="input-dark" placeholder="给今天起个名字" />
        </div>

        <div class="paper-card !p-5">
          <label class="mb-1.5 block text-xs text-white/45">类型</label>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="item in typeOptions"
              :key="item.value"
              type="button"
              class="rounded-full border px-4 py-2 text-sm transition"
              :class="type === item.value ? 'border-dusk/50 bg-dusk/15 text-dusk' : 'border-white/10 text-white/50 hover:text-white'"
              @click="type = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <div class="paper-card !p-5">
          <label class="mb-1.5 block text-xs text-white/45">可见范围</label>
          <div class="flex gap-2">
            <button
              type="button"
              class="flex-1 rounded-xl border px-3 py-2 text-sm transition"
              :class="visibility === 'private' ? 'border-star/50 bg-star/15 text-star' : 'border-white/10 text-white/50'"
              @click="visibility = 'private'"
            >
              仅我们可见
            </button>
            <button
              type="button"
              class="flex-1 rounded-xl border px-3 py-2 text-sm transition"
              :class="visibility === 'public' ? 'border-dusk/50 bg-dusk/15 text-dusk' : 'border-white/10 text-white/50'"
              @click="visibility = 'public'"
            >
              公开
            </button>
          </div>
        </div>
      </div>

      <div v-if="visibility === 'private'" class="paper-card mt-4 !p-5">
        <div v-if="isUnlocked" class="flex items-center justify-between gap-3 text-sm">
          <span class="text-star">✧ 小站密钥已解锁</span>
          <span class="text-xs text-white/35">私密内容会先加密再上传</span>
        </div>
        <div v-else class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div class="flex-1">
            <label class="mb-1.5 block text-xs text-white/45">小站密钥（你们俩约定的暗语，不是登录密码）</label>
            <input
              v-model="passphrase"
              type="password"
              name="vault-passphrase"
              class="input-dark"
              placeholder="输入你们约定的加密暗语"
              autocomplete="new-password"
              autocapitalize="off"
              spellcheck="false"
              @keyup.enter="handleUnlock"
            />
            <p class="mt-1.5 text-xs leading-5 text-white/30">
              这个密钥只存在你们脑子里，不会上传，也不是登录密码；忘了就解不开私密内容啦。
            </p>
          </div>
          <button type="button" class="btn-primary shrink-0" @click="handleUnlock">解锁</button>
        </div>
      </div>

      <div class="mt-4">
        <ClientOnly>
          <Editor v-model="body" :visibility="visibility" @upload-error="error = $event" />
          <template #fallback>
            <div class="paper-card text-sm text-white/40">编辑器加载中…</div>
          </template>
        </ClientOnly>
        <p class="mt-2 text-xs leading-5 text-white/30">
          图片可以直接粘贴或拖进编辑器；保存时会按当前“可见范围”决定存公开桶还是加密后的私密桶。
        </p>
      </div>

      <p v-if="error" class="mt-4 text-sm text-dusk">{{ error }}</p>
      <p v-if="message" class="mt-4 text-sm text-star">{{ message }}</p>

      <div class="mt-5 flex items-center justify-end gap-3">
        <span class="text-xs text-white/30">保存后可去日记页查看</span>
        <button class="btn-primary" :disabled="busy" @click="submit">
          {{ busy ? '保存中…' : '保存' }}
        </button>
      </div>
    </template>
  </div>
</template>