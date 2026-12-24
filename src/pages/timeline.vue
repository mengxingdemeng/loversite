<script setup lang="ts">
import { siteConfig } from '~/config/site'

const { user, init: initAuth } = useAuth()
const { isUnlocked, key, unlock } = useVault()
const { listPublic, listMemberEntries } = useEntries()

interface TimelineEvent {
  id: string
  date: string
  sortDate: number
  type: string
  title: string
  excerpt: string
  visibility: 'public' | 'private' | 'milestone'
  locked: boolean
}

const events = ref<TimelineEvent[]>([])
const loading = ref(true)
const error = ref('')
const vaultPassphrase = ref('')
const vaultError = ref('')
const unlocking = ref(false)

function plainExcerpt(body: string): string {
  return (body || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '[图片]')
    .replace(/[#>*_`~\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90)
}

function toTime(date: string): number {
  const value = date.length === 10 ? new Date(`${date}T00:00:00`) : new Date(date)
  return Number.isNaN(value.getTime()) ? 0 : value.getTime()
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

async function load() {
  loading.value = true
  error.value = ''
  try {
    await initAuth()
    const rows = user.value ? await listMemberEntries(100) : await listPublic(50)
    const resolved = await Promise.all(
      rows.map(async (row: any): Promise<TimelineEvent> => {
        const base = {
          id: row.id,
          date: row.created_at,
          sortDate: toTime(row.created_at),
          visibility: row.visibility as 'public' | 'private',
        }
        if (row.visibility === 'public') {
          return {
            ...base,
            type: row.payload?.type || 'note',
            title: row.payload?.title || '未命名',
            excerpt: plainExcerpt(row.payload?.body || ''),
            locked: false,
          }
        }
        if (!key.value) {
          return {
            ...base,
            type: 'private',
            title: '一篇加密记录',
            excerpt: '输入小站密钥后显示内容',
            locked: true,
          }
        }
        try {
          const { decryptJson } = await import('~/lib/crypto')
          const payload = await decryptJson<any>(row.ciphertext, row.iv, key.value)
          return {
            ...base,
            type: payload?.type || 'private',
            title: payload?.title || '未命名',
            excerpt: plainExcerpt(payload?.body || ''),
            locked: false,
          }
        } catch {
          return {
            ...base,
            type: 'private',
            title: '一篇加密记录',
            excerpt: '解密失败，请确认小站密钥是否一致',
            locked: true,
          }
        }
      }),
    )

    const list: TimelineEvent[] = [...resolved]
    if (siteConfig.togetherSince) {
      list.push({
        id: 'together',
        date: siteConfig.togetherSince,
        sortDate: toTime(siteConfig.togetherSince),
        type: 'milestone',
        title: '我们在一起啦',
        excerpt: '故事从这一天开始。',
        visibility: 'milestone',
        locked: false,
      })
    }
    events.value = list.sort((a, b) => a.sortDate - b.sortDate)
  } catch (err: any) {
    error.value = err?.message || '读取时间线失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(isUnlocked, load)
</script>

<template>
  <div class="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:pt-12">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Our timeline</p>
        <h1 class="mt-1 font-serif text-3xl text-white sm:text-4xl">我们的时间线</h1>
        <p class="mt-2 text-sm leading-6 text-white/45">纪念日、写下的文字、一起走过的节点，慢慢排成一条线。</p>
      </div>
      <NuxtLink to="/write" class="text-sm text-white/45 hover:text-white">写点什么 →</NuxtLink>
    </div>

    <p v-if="error" class="paper-card mt-6 text-sm text-dusk">{{ error }}</p>

    <div v-if="!siteConfig.togetherSince" class="paper-card mt-6 !p-5 text-sm leading-7 text-white/50">
      纪念日还没设置呢。主人可以在
      <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">src/config/site.ts</code>
      里把 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">togetherSince</code>
      填成 <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs text-amber">YYYY-MM-DD</code>，这条时间线就会多出“在一起”的起点。
    </div>

    <section v-if="user && !isUnlocked" class="paper-card mt-6 !p-5">
      <p class="text-sm text-white/65">解锁小站密钥后，时间线里也能显示私密记录。</p>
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
      <div v-if="loading" class="text-sm text-white/40">时间线读取中…</div>
      <div v-else-if="!events.length" class="paper-card text-sm leading-7 text-white/45">
        时间线还空着。写下第一篇日记，或者先把纪念日填上吧。
      </div>
      <div v-else class="relative ml-3 border-l border-white/10 pl-6 sm:ml-6 sm:pl-8">
        <article v-for="event in events" :key="event.id" class="relative pb-7 last:pb-0">
          <span
            class="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-night-900 sm:-left-[39px]"
            :class="event.visibility === 'milestone' ? 'bg-amber' : event.visibility === 'private' ? 'bg-star' : 'bg-dusk'"
          />
          <p class="text-[11px] uppercase tracking-[0.2em] text-white/35">
            {{ new Date(event.date.length === 10 ? `${event.date}T00:00:00` : event.date).toLocaleDateString('zh-CN') }}
          </p>
          <div class="paper-card mt-2 !p-4 sm:!p-5">
            <div class="flex flex-wrap items-center gap-2 text-[11px] text-white/35">
              <span class="rounded-full border border-white/10 px-2 py-0.5">
                {{ event.visibility === 'milestone' ? '纪念日' : event.visibility === 'private' ? '私密' : event.type }}
              </span>
              <span v-if="event.locked">🔒 未解锁</span>
            </div>
            <h2 class="mt-2 font-serif text-lg text-white">{{ event.title }}</h2>
            <p v-if="event.excerpt" class="mt-1.5 text-sm leading-7 text-white/55">{{ event.excerpt }}</p>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>