<script setup lang="ts">
import Vditor from 'vditor'
import 'vditor/dist/index.css'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const host = ref<HTMLDivElement | null>(null)
let editor: Vditor | null = null

onMounted(() => {
  if (!host.value) return
  editor = new Vditor(host.value, {
    mode: 'ir',
    value: props.modelValue,
    height: 420,
    placeholder: '今天想写点什么…',
    theme: 'dark',
    cache: { enable: false },
    toolbar: [
      'headings', 'bold', 'italic', 'strike', '|',
      'list', 'ordered-list', 'check', 'quote', '|',
      'link', 'upload', 'table', '|',
      'undo', 'redo', '|', 'edit-mode', 'fullscreen',
    ],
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
})
</script>

<template>
  <div ref="host" class="overflow-hidden rounded-2xl" />
</template>