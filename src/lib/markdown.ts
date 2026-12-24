import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  typographer: false,
})

export function renderMarkdown(source: string): string {
  if (typeof window === 'undefined') return ''
  const raw = md.render(source || '')
  return DOMPurify.sanitize(raw, {
    ADD_ATTR: ['target', 'rel'],
    // 允许 private:// 占位地址，前端会在渲染后把它解密成 blob URL。
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|private):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
  })
}