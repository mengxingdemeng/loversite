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
  const base = String((window as any).__NUXT__?.config?.app?.baseURL || '/')
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  const withBase = raw.replace(
    /(<img[^>]+src=")(?!https?:|data:|blob:|private:|\/)([^"]+)"/g,
    `$1${normalizedBase}$2"`,
  )
  return DOMPurify.sanitize(withBase, {
    ADD_ATTR: ['target', 'rel'],
    // 允许 private:// 占位地址，前端会在渲染后把它解密成 blob URL。
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|private):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
  })
}