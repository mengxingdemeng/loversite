# LoverSite · Markdown 编辑器选型（2026-12-24）

## 结论

**不用自己写编辑器，用现成的，自己只写“外壳 + 加密上传钩子 + 主题样式”。**

- **给忽晚的写作台首选：Vditor**
  - 支持所见即所得（wysiwyg）、即时渲染（ir，像 Typora）、分屏预览（sv）三种模式。
  - 中文、TypeScript、浏览器端、支持 Vue；对不懂 Markdown 的人最友好。
  - 用 `ir` 或 `wysiwyg` 模式，工具栏只留：标题、加粗、列表、引用、图片、表情。
- **备选：md-editor-v3**
  - Vue 3 原生（TSX + TypeScript），MIT，2026 年仍在更新（v7.x），SSR 支持较好。
  - 工具栏、暗黑主题、预览主题、图片粘贴/裁剪上传、Mermaid、KaTeX 都现成。
  - 但它是“源码 + 预览”分屏逻辑，更像 Markdown 编辑器，不是 Typora 那种即时所见即所得。
- **不推荐自己从零写 contenteditable**：光标、中文输入法、撤销栈、粘贴、移动端、选区都是坑，投入产出比低。
- 可自写的部分：工具栏裁剪、上传图片钩子、自动保存、主题 CSS 覆盖、私密图片渲染器。

## 备选对比

| 方案 | Vue 3/Nuxt | 写作体验 | 主题可控 | 接入成本 | 适合 |
|---|---|---|---|---|---|
| **Vditor** | 可用（client-only） | WYSIWYG / IR / 分屏 | 中（CSS 覆盖） | 低 | 非技术用户写作台 |
| **md-editor-v3** | Vue 3 原生，SSR 支持 | 分屏 Markdown | 高（主题/预览主题） | 低 | Vue 3 站点、要统一风格 |
| **Milkdown** | Vue 集成 | 所见即所得 | 高（ProseMirror 插件） | 中高 | 想深度定制编辑器 |
| **TipTap** | Vue 3 原生 | 富文本，Markdown 需扩展 | 最高（headless） | 中高 | 想完全自己设计 UI |
| **CodeMirror 6 + markdown-it** | 可用 | 纯源码 + 自写预览 | 最高 | 中 | 喜欢折腾、轻量控制 |
| Toast UI Editor | Vue wrapper | 分屏/WYSIWYG | 中 | 低 | 备选，维护活跃度一般 |

## Nuxt 3 接入注意点

1. 编辑器依赖 DOM，用 `<ClientOnly>` 或 `Editor.client.vue` 包起来；`/write` 路由可关闭 SSR，避免 hydration mismatch。
2. CSS 只在客户端引入：`onMounted` 或 client-only 插件里 `import 'vditor/dist/index.css'` / `import 'md-editor-v3/lib/style.css'`。
3. 图片上传走 `upload` / `onUploadImg` 钩子：
   - 压缩成 WebP、去 EXIF；
   - 公开内容 → 上传 `public-photos`，返回公开 URL；
   - 私密内容 → 加密成 `.enc` 上传 `private-photos`，Markdown 里写 `![alt](private://<imageId>)`；
   - 预览/阅读时由 `PrivateImage` 组件下载密文 → 解密 → `URL.createObjectURL` 显示。
4. 自动保存：`onSave` 或 `input` 防抖 5～10 秒，草稿加密后写 Supabase 的 `drafts` 表或 IndexedDB。
5. 渲染安全：预览/正文一律用 DOMPurify 清洗，禁止原始 HTML 或严格白名单；防 XSS 偷内存里的密钥。
6. 移动端：工具栏折叠、按钮 ≥ 44px、编辑/预览切换；Vditor 的 IR 模式在手机上比双栏舒服。

## 推荐落地

- `src/components/Editor.client.vue`：封装 Vditor，默认 IR 模式，简化工具栏。
- `src/components/PrivateImage.vue`：解析 `private://` 并解密显示。
- `src/lib/upload.ts`：压缩、去 EXIF、加密、上传、返回 URL / private id。
- 主站阅读页用 `markdown-it` 或 Vditor 预览渲染 + DOMPurify。

## 参考

- md-editor-v3: https://github.com/imzbf/md-editor-v3 ；文档 https://imzbf.github.io/md-editor-v3/zh-CN/api/
- Vditor: https://github.com/Vanessa219/vditor ；npm https://www.npmjs.com/package/vditor
- Milkdown: https://milkdown.dev/
- TipTap: https://tiptap.dev/