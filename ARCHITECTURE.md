# LoverSite · 需求与技术方案讨论

> 2026-12-24，主人提出的第一批硬需求。先记下来，等讨论定型后再开工。

## 一、已确认需求

- **双端适配**：手机和电脑都能舒服访问，界面要两端适配（建议移动优先）。
- **没有服务器**：只能部分托管到 GitHub，走免费静态托管路线。
- **分工**：主人负责开发；女朋友不懂技术，主要负责**写作 + 阅读**。
- **内容类型**：日记、文章、想法，后续可能加图片/相册。
- **私密性**：会有比较私密的内容，不能让别人看，要**密码验证**。
- **开发流程**：本地开发，推送到 GitHub 发布。
- **网页端写作**：希望能在网页端写东西、改内容，而不是每次都改代码。

## 二、关键结论（先记住）

1. **GitHub Pages 是公开静态托管，本身没有服务端鉴权。**
   - 免费个人账号基本只能把 Pages 当公开站点用；私有仓库不等于私有网站。
   - 前端 JS 里写密码检查 = 没上锁：密码在源码里，内容也在公开包里，F12 就能看/绕过。
   - 所以：**真正私密的内容不能被打包进 GitHub Pages 的公开静态文件里**。
2. **GitHub 网页端确实能写东西**：网页编辑文件 → commit → Pages/Actions 重新构建。但那是“改 Git 仓库”，对不懂技术的女朋友不友好，也不适合直接承载私密内容。
3. **静态站也能有真密码验证，但需要一个“服务端小入口”**：Serverless 函数 / 托管后端，校验通过后才把私密内容返回给浏览器。

## 三、方案对比

### 方案 A（推荐）：GitHub Pages 公开站 + Supabase 做私密区

- 公开部分：Vue/Nuxt 静态站，部署 GitHub Pages。
- 登录与私密数据：Supabase（Auth + Postgres + Storage + RLS 行级权限）。
- 忽晚用邮箱/密码登录（或魔法链接），打开 `/write` 直接写日记/文章/想法；选“公开”或“仅我们可见”。
- 私密内容存在 Supabase，权限由 RLS 在数据库层控制；未登录拿不到数据。
- 优点：不用自己养服务器；有现成登录、数据库、图片存储；权限可靠；开发量最小。
- 注意：免费项目长期不活跃可能暂停；国内访问速度需实测；anon key 可以公开，但 `service_role` key 绝不能进前端或仓库。

### 方案 B（全 GitHub 派）：GitHub Pages + Cloudflare Worker + 私有 GitHub 仓库

- 公开站仍在 GitHub Pages；私密内容放**另一个私有仓库**（Markdown/JSON + 图片）。
- Cloudflare Worker 做 BFF：校验登录会话 → 用存在 Worker 环境变量里的 fine-grained PAT 读私有仓库 → 返回私密内容；写作页通过 Worker 调 GitHub API commit。
- 优点：内容全在 Git，版本管理爽；符合“都用 GitHub”的极客感。
- 缺点：登录、会话 Cookie、限流、图片代理、编辑器都要自己写；比方案 A 多不少工程量。
- 注意：PAT 只能放 Worker secret；不要进前端；`workers.dev` 国内可能不稳，自定义域名更稳。

### 方案 C（只适合“防君子”）：纯静态 + 前端加密

- 例如 Staticrypt / pagecrypt：构建时把私密页面加密，浏览器输入密码后本地解密。
- 缺点：密文公开可下载，弱密码可离线爆破；图片、标题、文件大小等元数据可能泄露；不能算真正的安全。
- 结论：只适合“不想被随手点开”，不适合主人说的“不能让别人看”。

## 四、推荐落地架构（先按 A 聊）

```
GitHub 仓库（公开代码 + 公开内容）
        │ push
        ▼
GitHub Pages（公开首页 / 文章 / 时间轴 / 相册公开部分）
        │
        ├── 公开阅读：静态生成，直接打开
        │
        └── /login /write /private
                 │  Supabase Auth 登录
                 ▼
        Supabase（Postgres + Storage + RLS）
           ├─ private_entries（仅登录用户可读）
           ├─ public_entries（公开可读）
           └─ photos bucket（私密图片走签名 URL）
```

- **公开/私密分离**：同一篇内容有 `visibility` 字段；公开内容可在构建时生成静态页，私密内容只通过登录后的接口读取。
- **写作页**：专为忽晚做的“写作台”——三个入口“写日记 / 写文章 / 写想法”，Markdown 或纯文本 + 实时预览，自动保存草稿，发布时选公开/私密。不出现 GitHub、commit、仓库这些词。
- **阅读页**：手机底部导航（首页/日记/相册/我们），电脑顶部导航；私密内容登录后可见，公开内容不登录也能看。
- **登录**：先做邮箱 + 密码；之后再加“记住我”和重置密码。若嫌邮箱麻烦，可换共享口令 + 邀请码（但重置/多人管理不如邮箱规范）。
- **本地开发**：本地 `.env.local` 放 Supabase URL 和 anon key（anon key 可公开，但要配合 RLS）；service_role 只在 Supabase 控制台用，不写进代码。推 GitHub 前检查 `.gitignore`。
- **图片**：上传前压缩成 WebP、去 EXIF；私密图片放私有 bucket，用短时签名 URL；公开图片才进公开仓库/GitHub Pages。

## 五、双端适配要点

- 移动优先写 CSS：`clamp()` 字号、Grid/Flex 自适应、触控目标 ≥ 44px。
- 桌面：顶部导航/侧栏/多列相册；手机：底部 Tab、单列、抽屉菜单。
- 交互不依赖 hover；尊重 `prefers-reduced-motion`。
- 图片 `srcset` + 懒加载；首屏别塞大图；可选 PWA（添加到主屏幕）。

## 六、还需要主人拍板

1. 选方案 A（Supabase，省心）还是方案 B（全 GitHub，折腾但全在 Git）？
2. 私密范围：全部内容登录才可见，还是“公开撒糖 + 私密日记”混合？
3. 忽晚的登录方式：邮箱 + 密码 / 魔法链接 / 共享口令？
4. 技术栈：Nuxt（Vue 系，带路由和 SSR/静态生成）还是纯 Vue 3 + Vite + Tailwind？
5. 公开站是否要给别人看（朋友/十年之约），还是只给两个人？

## 七、方案 A 深入说明（2026-12-24 补充）

### 免费额度（官方 2026 价格页）

- Free：$0/月，2 个活跃项目，500 MB 数据库/项目，1 GB 文件存储，5 GB 出站流量（另有 5 GB 缓存出站），50,000 月活用户，API 请求不限量，500,000 Edge Function 调用/月。
- 免费项目 **7 天无活动会自动暂停**，暂停后数据保留，需去 Dashboard 手动恢复；恢复窗口为暂停后 1 年内。
- 免费版 **没有自动备份**；官方建议自行用 Supabase CLI `db dump` / `pg_dump` 导出，Storage 文件要单独备份。
- 免费版无 SLA；Pro 从 $25/月起，不暂停、带 7 天自动备份。

### 安全设计要点

- 前端只放 anon key（设计上可公开），真正权限靠 Postgres **RLS**；`service_role` key 只能留在控制台/服务端，绝不进前端和仓库。
- 关闭公开注册（Disable sign up），只在 Dashboard 手动建已秋、忽晚两个账号；或加邮箱白名单。
- 表设计建议：`entries`（type: diary/article/thought，visibility: public/private，author_id，title，content，created_at，updated_at）；`photos` 表 + 私有 Storage bucket。
- RLS 示例思路：`select` 允许 `visibility = 'public'` 或 `auth.role() = 'authenticated'`；`insert/update/delete` 要求 `auth.uid() = author_id`；私密图片 bucket 设为 private，用 `createSignedUrl` 短时访问。
- 必须测试：未登录用 anon key 查 `visibility='private'` 应为 0 行；用两个账号交叉验证读写边界。
- 数据存放海外（新加坡/东京等，无大陆区域），两人私密内容属于跨境存储；极端敏感内容建议上传前在浏览器端加密。

### 风险与对策

- 国内访问：GitHub Pages + Supabase 都在海外，移动网络下可能慢或偶发断连；优先选新加坡/东京区域，上线前用手机 4G/5G 实测。
- 照片流量：5 GB 出站不算大，照片压缩 WebP 后再上传；公开图可放 GitHub 仓库，私密图放 Supabase 私有 bucket。
- 数据备份：用 GitHub Actions 定时跑 `supabase db dump` + 同步 Storage 到私有备份位置，每月至少做一次恢复演练。
- 邮件：免费自带邮件发送额度低，两个账号建议控制台手动建号，不依赖公开注册。
- 结论：对两人小站，方案 A 的额度和可靠性够用，但“免费 + 无 SLA + 会暂停 + 无自动备份”要心里有数。

## 八、方案选择建议（2026-12-24）

**推荐顺序：先方案 A（Supabase）做出来 → 实测手机流量 → 不行再迁国内学生机。**

理由：

- 先用免费额度验证需求，不把精力耗在备案、Nginx、防火墙、续费上。
- 国内“免费一年”基本没有；1 个月试用不适合当长期生产环境，忘了续费/备份会直接影响忽晚写作。
- Supabase 自带 Auth + RLS + Storage，正好覆盖“她只写/读、私密内容要登录”的核心需求。
- 数据是 Postgres，可 `pg_dump` 迁移；前端代码可复用，迁移成本不算高。

**什么情况改选国内服务器：**

- 实测手机 4G/5G 访问 Supabase 登录慢/断联，影响体验。
- 主人想借这个项目练 Spring Boot + MySQL + Linux 部署。
- 愿意承担域名 ICP 备案、HTTPS、安全加固、定时备份与续费。

**如果走国内：**

- 别用 1 个月试用跑正式站；买腾讯云学生机 25.92 元/3 个月或新客 38 元/年起。
- Spring Boot + MySQL 建议 2核4G；2核2G 更适合 Node/NestJS + SQLite。
- 最好整站放国内服务器 + 域名备案，不建议“GitHub Pages 前端 + 国内 IP 后端”的缝合方案。

## 九、代码结构与业务加密

- 详见 `LoverSite\SECURITY-AND-CODE.md`：Nuxt 3 目录结构、entries/members/vault_meta 表与 RLS、浏览器端 PBKDF2+AES-GCM 加密、local/encrypted 与 local/plain 双份本地备份、scripts/backup.mjs 流程。
- 核心原则：公开内容明文；私密内容在浏览器加密后上传，Supabase 只存密文；本地保留全套代码 + 密文 + 解密明文（BitLocker 保护，gitignore）。