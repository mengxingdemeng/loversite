# LoverSite

已秋 & 忽晚的小站。

## 技术路线

- Nuxt 3 + TypeScript + Tailwind CSS（纯静态生成）
- 托管：GitHub Pages（`https://mengxingdemeng.github.io/loversite/`）
- 内容：`src/content/entries.json`、`src/content/photos.json` 与 `src/public/media/`
- 私密内容：浏览器端 PBKDF2（600,000 次）+ AES-GCM 256 加密，仓库只存密文
- 本地工作台：`npm run studio` → `http://localhost:4173`

## 写内容 / 发照片

```bash
npm run studio
```

1. 右上角输入“小站密钥”解锁（写私密内容时需要；首次保存私密内容会写入校验块）。
2. 写文字或选照片，选择公开 / 私密，点击保存。
3. 文件直接写入：
   - 文字：`src/content/entries.json`
   - 照片记录：`src/content/photos.json`
   - 图片文件：`src/public/media/entries/`、`src/public/media/photos/`
   - 私密图片加密后为 `.bin`，正文中引用 `private://media/...`
4. 检查后手动推送：

```bash
git add -A
git commit -m "update content"
git push
```

GitHub Actions 会自动构建并部署到 GitHub Pages。

## 本地开发

```powershell
$env:NUXT_APP_BASE_URL='/loversite/'
npm run generate
```

## 注意

- 不提交 `.studio-tmp/`、`.env.local`、明文私密内容、任何密钥文件。
- 小站密钥只保存在主人手里；仓库里只有盐值与密文。