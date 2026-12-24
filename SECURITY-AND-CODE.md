# LoverSite · 代码结构与业务加密方案

> 方案 A：GitHub Pages 公开静态前端 + Supabase（Auth / Postgres / Storage / RLS）。
> 目标：本地永远有一份「全套代码 + 加密原文 + 解密后明文」；Supabase 只看到私密内容的密文。

## 一、先分清四层“加密”

1. **传输层 HTTPS/TLS**：浏览器到 Supabase 自动加密，防偷听。不用自己写。
2. **平台静态加密（at rest）**：Supabase 对磁盘/备份做加密，防物理硬盘被偷；但平台管理员理论上能看到明文。**这不算业务加密**。
3. **业务加密 / 端到端加密（我们重点做）**：在浏览器里用 Web Crypto API 把私密内容加密成密文，再上传 Supabase；密钥只在你们手里，Supabase 只存密文。**这是真正的“别人看不到”**。
4. **本地落盘保护**：本地明文用 BitLocker / VeraCrypt 保护；`local/` 目录永不进公开 Git 仓库。

> 结论：公开内容不加密（本来就要给人看）；私密内容在浏览器端加密后再上传。

## 二、代码目录（Nuxt 3 + TypeScript + Tailwind + Supabase）

```text
LoverSite/
├─ src/
│  ├─ pages/
│  │  ├─ index.vue                 # 公开首页：天数、公开文章、时间轴
│  │  ├─ login.vue                 # Supabase Auth 登录
│  │  ├─ write.vue                 # 忽晚写作台：写日记/文章/想法
│  │  ├─ diary/[id].vue            # 阅读页（公开或登录后私密）
│  │  └─ settings.vue              # 头像、纪念日、暗号等
│  ├─ composables/
│  │  ├─ useAuth.ts                # 登录态、退出
│  │  ├─ useVault.ts               # 输入“小站密钥”→ 派生密钥；只存内存
│  │  └─ useEntries.ts             # 增删改查；私密内容先加密再 upsert
│  ├─ lib/
│  │  ├─ crypto.ts                 # AES-GCM / PBKDF2 加解密，前后端共用
│  │  └─ supabase.ts               # createClient(url, anonKey)
│  └─ components/                  # 双端 UI 组件
├─ supabase/
│  └─ migrations/
│     ├─ 001_schema.sql            # 表、RLS、Storage bucket
│     └─ 002_vault_meta.sql        # salt、key_version
├─ scripts/
│  ├─ backup.mjs                   # 拉取全部密文 + 图片，离线解密到 local/plain
│  └─ restore.mjs                  # 本地明文重新加密并上传（灾难恢复）
├─ local/                          # gitignore！只存在主人电脑/备份盘
│  ├─ encrypted/                   # 从 Supabase 原样导出的密文 + .enc 图片
│  └─ plain/                       # 解密后的 Markdown + 图片（明文，给主人看和改）
├─ .env.local                      # 本地密钥，gitignore
├─ .env.example                    # 只写变量名，不写值
└─ .gitignore                      # 忽略 .env.local、local/、node_modules、.nuxt
```

公开仓库只放代码和 SQL 迁移；`local/` 和 `.env.local` 永远不 push。

## 三、Supabase 数据模型与 RLS

### 表设计

```sql
-- 只允许这两个账号读私密内容
create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id),
  visibility text not null check (visibility in ('public','private')),
  payload jsonb,          -- 公开内容明文：{type,title,body,tags}
  ciphertext text,        -- 私密内容密文：整个 JSON 加密后的 base64
  iv text,                -- AES-GCM 随机 12 字节 IV 的 base64
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (visibility = 'public' and payload is not null and ciphertext is null)
    or
    (visibility = 'private' and ciphertext is not null and iv is not null)
  )
);

alter table public.entries enable row level security;

create policy "entries_select_public_or_member" on public.entries
for select to anon, authenticated
using (visibility = 'public' or public.is_member());

create policy "entries_insert_own" on public.entries
for insert to authenticated
with check (author_id = auth.uid() and public.is_member());

create policy "entries_update_own" on public.entries
for update to authenticated
using (author_id = auth.uid() and public.is_member())
with check (author_id = auth.uid() and public.is_member());

create policy "entries_delete_own" on public.entries
for delete to authenticated
using (author_id = auth.uid() and public.is_member());

-- 存放盐值，不是秘密，但只让成员读
create table public.vault_meta (
  id int primary key check (id = 1),
  salt text not null,
  key_version int not null default 1
);
alter table public.vault_meta enable row level security;
create policy "vault_meta_read_member" on public.vault_meta
for select to authenticated using (public.is_member());
```

### 私密图片 bucket

- `private-photos`：private bucket；Storage policy 只允许 `is_member()` 读写；文件内容本身是浏览器加密后的 `.enc`。
- `public-photos`：public bucket，放公开相册图片；上传前压缩 WebP、去掉 EXIF。

## 四、业务加密在哪里发生

### 1. 浏览器端：`src/lib/crypto.ts`

```ts
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) =>
  Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveVaultKey(passphrase: string, saltB64: string) {
  const baseKey = await crypto.subtle.importKey(
    'raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: unb64(saltB64), iterations: 600_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptJson(value: unknown, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value))
  );
  return { ciphertext: b64(ct), iv: b64(iv) };
}

export async function decryptJson<T>(ciphertext: string, iv: string, key: CryptoKey): Promise<T> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ciphertext)
  );
  return JSON.parse(dec.decode(plain)) as T;
}
```

### 2. `src/composables/useVault.ts`

- 登录后从 `vault_meta` 拿 `salt`。
- 弹出输入框让主人输入“小站密钥”（**不是登录密码**），`deriveVaultKey` 派生密钥。
- 密钥只放 `shallowRef` 内存，不写 localStorage / sessionStorage / cookie。
- 可加 15 分钟无操作自动锁定；锁定时清空密钥。

### 3. `src/composables/useEntries.ts`

```ts
async function saveEntry(draft: EntryDraft) {
  if (draft.visibility === 'public') {
    await supabase.from('entries').upsert({
      id: draft.id,
      author_id: user.value.id,
      visibility: 'public',
      payload: draft,
    });
  } else {
    if (!vaultKey.value) throw new Error('请先解锁小站密钥');
    const { ciphertext, iv } = await encryptJson(draft, vaultKey.value);
    await supabase.from('entries').upsert({
      id: draft.id,
      author_id: user.value.id,
      visibility: 'private',
      ciphertext,
      iv,
    });
  }
}
```

- 列表：公开内容直接读 `payload`；私密内容读回 `ciphertext` + `iv` 后在前端解密。
- 私密搜索只能在前端解密后做；记录量小，没问题。
- 私密图片：前端压缩 → 去 EXIF → `encryptBytes` → 上传 `.enc` 到 `private-photos`；显示时下载再解密成 Blob URL。

## 五、本地全套副本：加密 + 明文都留

### 目标

主人电脑本地同时具备：

1. **全套代码**：`LoverSite/` Git 仓库 + `supabase/migrations` + `scripts/`，Supabase 挂了也能重建。
2. **加密原文**：`local/encrypted/`，Supabase 里是什么密文，本地就存什么。
3. **解密明文**：`local/plain/`，Markdown/JSON + 图片，主人直接可读可改。
4. **公开内容**：也一起拉下来；公开/私密都归档在 `local/plain/`。

### `scripts/backup.mjs` 流程

1. 从 `.env.local` 读 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`（仅本地用，绝不能进前端/仓库）。
2. 拉取 `entries` 全表，写入 `local/encrypted/entries.json`。
3. 递归下载 `private-photos`、`public-photos` 到 `local/encrypted/images/`。
4. 终端提示输入“小站密钥”（或从 Windows 凭据管理器取），`deriveVaultKey` 后：
   - 私密条目解密为 `local/plain/entries/YYYY/MM/<id>.md`，带 frontmatter；
   - 私密图片解密为 `local/plain/images/<id>.jpg`；
   - 公开条目也写成 Markdown 放 `local/plain/entries/`。
5. 生成 `local/backup-meta.json`：时间、条目数、图片数、`key_version`。

### 恢复

- Supabase 误删/换项目：`scripts/restore.mjs` 读 `local/plain`，重新用当前 salt 加密，upsert 回 Supabase，图片重新上传。
- 本地明文丢了、只剩加密副本：用同一“小站密钥”从 `local/encrypted/` 解密。
- 建议：本地跑 Windows 任务计划每周 `npm run backup`；同时把 `local/encrypted/` 推到**私有备份仓库**或移动硬盘。

### 本地明文安全

- `local/plain/` 是唯一明文副本所在地，必须放在 BitLocker 加密盘；不要放桌面同步盘/网盘自动同步。
- 出门备份用 7-Zip AES-256 打包 `LoverSite-local-plain-YYYYMMDD.7z`。
- `.gitignore` 必须包含：`.env.local`、`local/`、`node_modules/`、`.nuxt/`、`.output/`。
- 提交前跑 `git status --short` 检查有没有 `local/` 或 `.env.local`。

## 六、密钥管理与风险

- **两把锁**：Supabase 账号密码管“能不能取到密文”；小站密钥管“能不能解密”。只拿到数据库也看不懂。
- **密钥丢失 = 私密内容永远打不开**：小站密钥必须抄在纸上/密码管理器里，不能只存浏览器。
- **不要复用登录密码**：小站密钥用 4～6 个随机词组成的 Long Passphrase（如 `correct-horse-battery-staple` 风格，别用真示例）。
- **XSS 风险**：解锁期间密钥在内存，恶意脚本可偷；因此只用自己写的组件、不引第三方统计脚本、加 CSP。
- **平台加密不是业务加密**：Supabase 的 at-rest 加密只能防硬盘被偷；要防平台/他人看到内容，必须客户端加密。
- **公开内容不要放密文**：公开就是公开，写之前想清楚；私密转公开 = 先解密再以明文发布。

## 七、下一步

1. 初始化 Nuxt 3 + TypeScript + Tailwind 项目与 Git。
2. 建 Supabase 项目，跑 `001_schema.sql`，关闭注册，手动建两个账号。
3. 写 `crypto.ts` / `useVault.ts` / `useEntries.ts` + `/login` `/write`。
4. 写 `scripts/backup.mjs`，本地跑通“加密 → 云端 → 拉回解密”。
5. 手机流量测速；通过后做首页、时间轴、相册、追剧等。