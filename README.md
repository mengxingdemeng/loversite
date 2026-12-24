# LoverSite

已秋 & 忽晚的小站。

## 技术路线

- Nuxt 3 + TypeScript + Tailwind CSS + Vditor + Supabase（Auth / Postgres / Storage / RLS）
- 托管：GitHub Pages（公开静态前端）
- 私密内容：浏览器端 PBKDF2 + AES-GCM 加密，Supabase 只存密文
- 本地：保留全套代码 + `local/encrypted` 密文 + `local/plain` 解密明文（均 gitignore）

## 当前状态

仓库已创建，等待本地 Nuxt 骨架、Supabase SQL 迁移与文档一起提交。

## 注意

- 不提交 `.env.local`、`local/`、明文日记、`service_role` key。
- 私密内容只以密文形式进入 Supabase；小站密钥只保存在主人手里。
