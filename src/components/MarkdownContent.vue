<script setup lang="ts">
import { renderMarkdown } from '~/lib/markdown'

const props = defineProps<{ content: string }>()

const html = computed(() => renderMarkdown(props.content))
const root = ref<HTMLDivElement | null>(null)
const { key } = useVault()
const { resolvePrivateImage } = useImages()
const blobUrls: string[] = []
let runId = 0

async function resolveImages() {
  const currentRun = ++runId
  await nextTick()
  if (!root.value) return
  const imgs = Array.from(root.value.querySelectorAll('img'))
  for (const img of imgs) {
    const original = img.dataset.privateSrc || img.getAttribute('src') || ''
    if (!original.startsWith('private://')) continue
    img.dataset.privateSrc = original
    img.classList.remove('md-private-locked')
    if (!key.value) {
      img.removeAttribute('src')
      img.alt = '🔒 解锁小站密钥后查看'
      img.classList.add('md-private-locked')
      continue
    }
    try {
      const url = await resolvePrivateImage(original.slice('private://'.length), key.value)
      if (currentRun !== runId) {
        URL.revokeObjectURL(url)
        return
      }
      blobUrls.push(url)
      img.src = url
    } catch {
      img.removeAttribute('src')
      img.alt = '私密图片解密失败'
      img.classList.add('md-private-locked')
    }
  }
}

onMounted(resolveImages)
watch(() => [props.content, key.value], resolveImages, { flush: 'post' })
onBeforeUnmount(() => {
  runId++
  for (const url of blobUrls) URL.revokeObjectURL(url)
})
</script>

<template>
  <div ref="root" class="markdown-body" v-html="html" />
</template>