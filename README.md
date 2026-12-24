# LoverSite

已秋 & 忽晚的小站。

- 技术路线：Nuxt 3 + TypeScript + Tailwind CSS + Vditor + Supabase（Auth / Postgres / Storage / RLS）
- 托管：GitHub Pages（公开静态前端）
- 私密内容：浏览器端 PBKDF2 + AES-GCM 加密，Supabase 只存密文
- 本地：保留全套代码 + `local/encrypted` 密文 + `local/plain` 解密明文（均 gitignore）
- Markdown 编辑器：Vditor（IR 模式）

## 文档

- [架构与方案](docs/ARCHITECTURE.md)
- [代码结构与业务加密](docs/SECURITY-AND-CODE.md)
- [视觉与体验设计指南](docs/DESIGN-GUIDE.md)
- [Markdown 编辑器选型](docs/EDITOR-CHOICE.md)
- [开工前准备清单](docs/SETUP-CHECKLIST.md)
- [想法收集箱](docs/IDEAS.md)

## 注意

- 不提交 `.env.local`、`local/`、明文日记、`service_role` key。
- 私密内容只以密文形式进入 Supabase；小站密钥只保存在主人手里。
