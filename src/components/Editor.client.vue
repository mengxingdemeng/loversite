<script setup lang="ts">
import Vditor from 'vditor'
import 'vditor/dist/index.css'
import type { ImageVisibility } from '~/composables/useImages'

const props = withDefaults(defineProps<{ modelValue: string; visibility?: ImageVisibility }>(), {
  visibility: 'private',
})
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'upload-error', message: string): void
}>()

const host = ref<HTMLDivElement | null>(null)
const { registerPendingImage, releasePendingImage } = useImages()
let editor: Vditor | null = null
const pendingUrls: string[] = []

onMounted(() => {
  if (!host.value) return
  editor = new Vditor(host.value, {
    mode: 'ir',
    value: props.modelValue,
    height: 420,
    placeholder: '今天想写点什么… 可以直接粘贴或拖拽图片进来',
    theme: 'dark',
    cache: { enable: false },
    toolbar: [
      'headings', 'bold', 'italic', 'strike', '|',
      'list', 'ordered-list', 'check', 'quote', '|',
      'link', 'upload', 'table', '|',
      'undo', 'redo', '|', 'edit-mode', 'fullscreen',
    ],
    upload: {
      accept: 'image/*',
      multiple: true,
      max: 20 * 1024 * 1024,
      handler: async (files: File[]) => {
        try {
          for (const file of files) {
            const { url } = await registerPendingImage(file)
            pendingUrls.push(url)
            editor?.insertValue(`\n![图片](${url})\n`)
          }
          if (editor) emit('update:modelValue', editor.getValue())
          return null
        } catch (err: any) {
          const message = err?.message || '图片处理失败'
          emit('upload-error', message)
          return message
        }
      },
    },
    preview: {
      theme: { current: 'dark' },
      hljs: { style: 'monokai' },
    },
    input: (value: string) => emit('update:modelValue', value),
    after: () => {
      editor?.setValue(props.modelValue || '')
    },
  })
})

watch(
  () => props.modelValue,
  (value) => {
    if (editor && editor.getValue() !== value) editor.setValue(value)
  },
)

onBeforeUnmount(() => {
  editor?.destroy()
  editor = null
  for (const url of pendingUrls) releasePendingImage(url)
  pendingUrls.length = 0
})
</script>

<template>
  <div ref="host" class="overflow-hidden rounded-2xl" />
</template>