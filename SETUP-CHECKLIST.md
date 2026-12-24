# LoverSite · 开工前准备清单

> 结论：GitHub 仓库和 Supabase 项目都可以提前建好；但**先别把私密内容传上去**，先建空项目、跑通权限，再开始写。
> 下面按顺序做，做完把「可公开信息」发给肉包即可。

## 一、GitHub（提前建）

1. 新建 **public 仓库**：建议名 `loversite`（或 `LoverSite`）。
   - 只放代码、SQL 迁移、文档、公开素材。
   - **绝不放** `.env.local`、`local/`、明文日记、`service_role` key。
2. 本地先建 `.gitignore`：
   ```gitignore
   node_modules/
   .nuxt/
   .output/
   .env
   .env.local
   local/
   .DS_Store
   ```
3. 可选：新建一个 **private 仓库** `loversite-vault-backup`，以后只推 `local/encrypted/`（密文备份）。明文永远不进任何 Git。
4. 等仓库有代码后：Settings → Pages → Source 选 **GitHub Actions**（后续我们放 Nuxt 构建 workflow）。
5. 如果主人愿意把仓库交给肉包来建，需要先授权 GitHub 连接器；目前它还没授权。

## 二、Supabase（提前建）

1. 打开 https://supabase.com/dashboard 登录 → New project。
   - 项目名：`loversite`
   - 区域：优先 **Singapore / Tokyo**（国内访问相对近）
   - 数据库密码：用密码管理器生成，保存好。
2. 项目建好后，在 Settings → API 找到：
   - `Project URL`（可公开）
   - `anon public key`（可公开，前端用）
   - `service_role key`（**只放本地 `.env.local`，不要发聊天、不要进 Git**）
3. 把 Project URL 和 anon key 记到本地 `.env.local`：
   ```env
   NUXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NUXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...   # 只给本地备份脚本用
   ```
4. SQL Editor 里跑 `supabase/migrations/001_schema.sql`（等肉包写好）；跑完在 Table Editor 确认 `members` / `entries` / `vault_meta` 三张表。
5. Authentication → Providers → Email：
   - 关闭 **Allow new users to sign up**（只留两个账号）。
   - 手动 Add user：已秋、忽晚 各一个（邮箱 + 强密码），顺便把两个 UUID 插进 `members` 表。
   - 配好 Site URL / Redirect URLs：本地 `http://localhost:3000`，上线后加 GitHub Pages 地址。
6. Storage：新建两个 bucket：
   - `private-photos`：Private
   - `public-photos`：Public
   - 按 `SECURITY-AND-CODE.md` 配 Storage policy。
7. 安全自测：
   - 未登录用 anon key 查 `entries`，`visibility='private'` 必须返回 0 行。
   - 登录后能看到私密密文，但没小站密钥解不出来。

## 三、本地环境

- Node.js 20+（用 `nvm` 切版本）。
- Git 已配置 user.name / user.email。
- 项目路径：`C:\Users\zhanghuaxiang\Desktop\LoverSite`。
- 本地明文备份目录 `local/` 放在 BitLocker 加密盘；`local/plain/` 不要放网盘自动同步。

## 四、需要主人给肉包的东西

可以发聊天：
- GitHub 仓库地址（或授权 GitHub 后让我建）。
- Supabase `Project URL` + `anon public key`。
- 两个账号的邮箱（不用发密码）。
- 在一起日期、双方头像、站点名字/主视觉偏好。

**不要发聊天**：`service_role key`、数据库密码、账号密码、小站密钥。这些只写进本地 `.env.local` 或密码管理器。

## 五、建议顺序

1. 主人建 GitHub public 仓库 + Supabase 项目。
2. 肉包生成本地 Nuxt 骨架、SQL 迁移、`.env.example`、`.gitignore`。
3. 主人把 URL / anon key 填进 `.env.local`，跑 SQL、建账号。
4. 本地跑通登录 + 写入 + 加密 + 备份。
5. 推 GitHub → 配 Pages → 手机流量实测。