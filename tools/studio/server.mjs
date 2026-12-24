import { createServer } from 'node:http'
import { readFile, writeFile, unlink, mkdir, copyFile } from 'node:fs/promises'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { webcrypto, randomUUID } from 'node:crypto'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const ROOT = resolve(__dirname, '..', '..')
const CONTENT_DIR = join(ROOT, 'src', 'content')
const PUBLIC_DIR = join(ROOT, 'src', 'public')
const MEDIA_DIR = join(PUBLIC_DIR, 'media')
const TMP_DIR = join(ROOT, '.studio-tmp')
const VEDITOR_DIST = join(ROOT, 'node_modules', 'vditor', 'dist')
const PORT = Number(process.env.STUDIO_PORT || 4173)
const HOST = '127.0.0.1'

for (const dir of [TMP_DIR, join(MEDIA_DIR, 'entries'), join(MEDIA_DIR, 'photos')]) {
  await mkdir(dir, { recursive: true })
}

const subtle = webcrypto.subtle
const encoder = new TextEncoder()
const decoder = new TextDecoder()

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
}

let vaultKey = null

function b64encode(bytes) {
  return Buffer.from(bytes).toString('base64')
}
function b64decode(text) {
  return new Uint8Array(Buffer.from(text, 'base64'))
}
function readEntriesFile() {
  return JSON.parse(readFileSync(join(CONTENT_DIR, 'entries.json'), 'utf8'))
}
function readPhotosFile() {
  return JSON.parse(readFileSync(join(CONTENT_DIR, 'photos.json'), 'utf8'))
}
function writeEntriesFile(data) {
  writeFileSync(join(CONTENT_DIR, 'entries.json'), `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}
function writePhotosFile(data) {
  writeFileSync(join(CONTENT_DIR, 'photos.json'), `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

async function deriveKey(passphrase, saltB64) {
  const baseKey = await subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return subtle.deriveKey(
    { name: 'PBKDF2', salt: b64decode(saltB64), iterations: 600000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function encryptBytes(bytes, iv, key = vaultKey) {
  const cipher = await subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)
  return new Uint8Array(cipher)
}
async function decryptBytes(cipherBytes, iv, key) {
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes)
  return new Uint8Array(plain)
}

async function encryptJson(value, key = vaultKey) {
  const iv = webcrypto.getRandomValues(new Uint8Array(12))
  const cipher = await encryptBytes(encoder.encode(JSON.stringify(value)), iv, key)
  return { ciphertext: b64encode(cipher), iv: b64encode(iv) }
}
async function decryptJson(ciphertextB64, ivB64, key) {
  const plain = await decryptBytes(b64decode(ciphertextB64), b64decode(ivB64), key)
  return JSON.parse(decoder.decode(plain))
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(body)
}
function sendError(res, status, message) {
  sendJson(res, status, { error: message })
}

async function readBody(req, limit = 80 * 1024 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('请求体过大')
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function safeExt(name, mime) {
  const ext = extname(name || '').toLowerCase()
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(ext)) return ext === '.jpeg' ? '.jpg' : ext
  return EXT_BY_MIME[mime] || '.webp'
}

function dataUrlToBuffer(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl || '')
  if (!match) throw new Error('图片数据格式不对')
  return { mime: match[1], bytes: Buffer.from(match[2], 'base64') }
}

async function serveFile(res, filePath, cache = false) {
  try {
    const data = await readFile(filePath)
    const ext = extname(filePath).toLowerCase()
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': cache ? 'public, max-age=3600' : 'no-store',
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('not found')
  }
}

function isInside(parent, child) {
  const p = resolve(parent)
  const c = resolve(child)
  return c === p || c.startsWith(`${p}${sep}`)
}

async function processTempImages(body, visibility) {
  const refs = new Set()
  const re = /\/tmp\/([a-zA-Z0-9-]+\.[a-z0-9]+)/g
  let m
  while ((m = re.exec(body || ''))) refs.add(m[1])
  let result = body || ''
  for (const tmpName of refs) {
    const tmpPath = join(TMP_DIR, tmpName)
    if (!existsSync(tmpPath)) continue
    const bytes = await readFile(tmpPath)
    const ext = extname(tmpName).toLowerCase()
    const id = randomUUID()
    let targetRel
    if (visibility === 'private') {
      if (!vaultKey) throw new Error('保存私密内容前请先解锁小站密钥')
      const iv = webcrypto.getRandomValues(new Uint8Array(12))
      const cipher = await encryptBytes(new Uint8Array(bytes), iv)
      const out = new Uint8Array(12 + cipher.length)
      out.set(iv, 0)
      out.set(cipher, 12)
      const fileName = `${id}.bin`
      await writeFile(join(MEDIA_DIR, 'entries', fileName), out)
      targetRel = `private://media/entries/${fileName}`
    } else {
      const fileName = `${id}${ext}`
      await writeFile(join(MEDIA_DIR, 'entries', fileName), bytes)
      targetRel = `media/entries/${fileName}`
    }
    result = result.split(`/tmp/${tmpName}`).join(targetRel)
    await unlink(tmpPath).catch(() => {})
  }
  return result
}

async function getEntryPayload(id) {
  const data = readEntriesFile()
  const entry = data.entries.find((e) => e.id === id)
  if (!entry) return null
  if (entry.visibility === 'public') return entry
  if (!vaultKey) throw new Error('请先解锁小站密钥')
  const payload = await decryptJson(entry.ciphertext, entry.iv, vaultKey)
  return { ...entry, ...payload }
}

async function handleApi(req, res, url) {
  const { pathname } = url

  if (req.method === 'GET' && pathname === '/api/state') {
    const entriesData = readEntriesFile()
    const photosData = readPhotosFile()
    return sendJson(res, 200, {
      unlocked: Boolean(vaultKey),
      hasVerifier: Boolean(entriesData.vault?.verifier),
      vault: { salt: entriesData.vault?.salt || '' },
      entries: (entriesData.entries || []).map((e) => ({
        id: e.id,
        type: e.visibility === 'private' ? 'private' : e.type,
        title: e.visibility === 'private' ? '私密记录' : e.title,
        visibility: e.visibility,
        author: e.author || '',
        createdAt: e.createdAt,
        updatedAt: e.updatedAt || e.createdAt,
      })),
      photos: (photosData.photos || []).map((p) => ({
        id: p.id,
        visibility: p.visibility || 'public',
        caption: p.caption || '',
        path: p.path,
        createdAt: p.createdAt,
      })),
      base: '/loversite/',
    })
  }

  if (req.method === 'POST' && pathname === '/api/unlock') {
    const body = await readBody(req)
    const passphrase = String(body.passphrase || '')
    if (!passphrase) return sendError(res, 400, '请输入小站密钥')
    const entriesData = readEntriesFile()
    const salt = entriesData.vault?.salt
    if (!salt) return sendError(res, 500, 'entries.json 缺少 vault.salt')
    try {
      const key = await deriveKey(passphrase, salt)
      const verifier = entriesData.vault?.verifier
      if (verifier?.ciphertext && verifier?.iv) {
        const check = await decryptJson(verifier.ciphertext, verifier.iv, key)
        if (check?.mark !== 'loversite-vault') return sendError(res, 401, '小站密钥不对')
      }
      vaultKey = key
      return sendJson(res, 200, { unlocked: true })
    } catch {
      return sendError(res, 401, '小站密钥不对')
    }
  }

  if (req.method === 'POST' && pathname === '/api/lock') {
    vaultKey = null
    return sendJson(res, 200, { unlocked: false })
  }

  if (req.method === 'POST' && pathname === '/api/tmp') {
    const body = await readBody(req)
    const { mime, bytes } = dataUrlToBuffer(body.dataUrl)
    if (!mime.startsWith('image/')) return sendError(res, 400, '只能上传图片')
    if (bytes.length > 20 * 1024 * 1024) return sendError(res, 400, '图片不能超过 20MB')
    const ext = safeExt(body.filename, mime)
    const name = `${randomUUID()}${ext}`
    await writeFile(join(TMP_DIR, name), bytes)
    return sendJson(res, 200, { url: `/tmp/${name}`, name })
  }

  if (req.method === 'GET' && pathname === '/api/entry') {
    const id = url.searchParams.get('id')
    try {
      const payload = await getEntryPayload(id)
      if (!payload) return sendError(res, 404, '条目不存在')
      const { ciphertext, iv, ...safe } = payload
      return sendJson(res, 200, safe)
    } catch (err) {
      return sendError(res, 401, err.message || '读取失败')
    }
  }

  if (req.method === 'POST' && pathname === '/api/save-entry') {
    const body = await readBody(req)
    const visibility = body.visibility === 'private' ? 'private' : 'public'
    const type = ['diary', 'article', 'thought'].includes(body.type) ? body.type : 'diary'
    const title = String(body.title || '').trim() || '未命名'
    const author = String(body.author || '').trim() || '已秋'
    const id = body.id || randomUUID()
    const now = new Date().toISOString()
    const data = readEntriesFile()
    const existing = (data.entries || []).find((e) => e.id === id)
    const createdAt = existing?.createdAt || body.createdAt || now

    try {
      const bodyWithAssets = await processTempImages(String(body.body || ''), visibility)
      let next
      if (visibility === 'private') {
        if (!vaultKey) return sendError(res, 401, '保存私密内容前请先解锁小站密钥')
        const payload = { type, title, body: bodyWithAssets, author }
        const encrypted = await encryptJson(payload)
        next = { id, visibility: 'private', author, createdAt, updatedAt: now, ...encrypted }
        if (!data.vault.verifier) {
          data.vault.verifier = await encryptJson({ mark: 'loversite-vault', createdAt: now })
        }
      } else {
        next = {
          id,
          type,
          title,
          body: bodyWithAssets,
          visibility: 'public',
          author,
          createdAt,
          updatedAt: now,
        }
      }

      if (existing) data.entries = data.entries.map((e) => (e.id === id ? next : e))
      else data.entries.unshift(next)
      writeEntriesFile(data)
      return sendJson(res, 200, { ok: true, id, visibility })
    } catch (err) {
      return sendError(res, 400, err.message || '保存失败')
    }
  }

  if (req.method === 'POST' && pathname === '/api/delete-entry') {
    const body = await readBody(req)
    const data = readEntriesFile()
    const before = data.entries.length
    data.entries = data.entries.filter((e) => e.id !== body.id)
    if (data.entries.length === before) return sendError(res, 404, '条目不存在')
    writeEntriesFile(data)
    return sendJson(res, 200, { ok: true })
  }

  if (req.method === 'POST' && pathname === '/api/save-photo') {
    const body = await readBody(req)
    const visibility = body.visibility === 'private' ? 'private' : 'public'
    const tmpName = String(body.tmpName || '')
    if (!/^[a-zA-Z0-9-]+\.[a-z0-9]+$/.test(tmpName)) return sendError(res, 400, '先选择一张照片')
    const tmpPath = join(TMP_DIR, tmpName)
    if (!existsSync(tmpPath)) return sendError(res, 400, '临时图片不存在，请重新选择')
    const id = body.id || randomUUID()
    const now = new Date().toISOString()
    const data = readPhotosFile()
    const existing = (data.photos || []).find((p) => p.id === id)
    const ext = extname(tmpName).toLowerCase()
    const bytes = await readFile(tmpPath)
    let path
    if (visibility === 'private') {
      if (!vaultKey) return sendError(res, 401, '保存私密照片前请先解锁小站密钥')
      const iv = webcrypto.getRandomValues(new Uint8Array(12))
      const cipher = await encryptBytes(new Uint8Array(bytes), iv)
      const out = new Uint8Array(12 + cipher.length)
      out.set(iv, 0)
      out.set(cipher, 12)
      const fileName = `${id}.bin`
      await writeFile(join(MEDIA_DIR, 'photos', fileName), out)
      path = `media/photos/${fileName}`
    } else {
      const fileName = `${id}${ext === '.jpeg' ? '.jpg' : ext}`
      await writeFile(join(MEDIA_DIR, 'photos', fileName), bytes)
      path = `media/photos/${fileName}`
    }
    const next = {
      id,
      visibility,
      path,
      caption: String(body.caption || '').trim(),
      width: Number(body.width || 0) || 0,
      height: Number(body.height || 0) || 0,
      createdAt: existing?.createdAt || now,
    }
    if (existing) data.photos = data.photos.map((p) => (p.id === id ? next : p))
    else data.photos.unshift(next)
    writePhotosFile(data)
    await unlink(tmpPath).catch(() => {})
    return sendJson(res, 200, { ok: true, id })
  }

  if (req.method === 'POST' && pathname === '/api/delete-photo') {
    const body = await readBody(req)
    const data = readPhotosFile()
    const before = data.photos.length
    data.photos = data.photos.filter((p) => p.id !== body.id)
    if (data.photos.length === before) return sendError(res, 404, '照片不存在')
    writePhotosFile(data)
    return sendJson(res, 200, { ok: true })
  }

  return sendError(res, 404, '接口不存在')
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    const pathname = decodeURIComponent(url.pathname)

    if (pathname.startsWith('/api/')) return await handleApi(req, res, url)

    if (pathname === '/' || pathname === '/index.html') {
      return await serveFile(res, join(__dirname, 'index.html'))
    }
    if (pathname.startsWith('/tmp/')) {
      const name = pathname.slice('/tmp/'.length)
      if (!/^[a-zA-Z0-9-]+\.[a-z0-9]+$/.test(name)) return sendError(res, 400, 'bad path')
      return await serveFile(res, join(TMP_DIR, name))
    }
    if (pathname.startsWith('/preview/')) {
      const rel = pathname.slice('/preview/'.length)
      const target = join(PUBLIC_DIR, rel)
      if (!isInside(PUBLIC_DIR, target)) return sendError(res, 400, 'bad path')
      return await serveFile(res, target)
    }
    if (pathname.startsWith('/vditor/dist/')) {
      const rel = pathname.slice('/vditor/dist/'.length)
      const target = join(VEDITOR_DIST, rel)
      if (!isInside(VEDITOR_DIST, target)) return sendError(res, 400, 'bad path')
      return await serveFile(res, target, true)
    }

    res.writeHead(404)
    res.end('not found')
  } catch (err) {
    console.error(err)
    if (!res.headersSent) sendError(res, 500, err?.message || '服务器错误')
    else res.end()
  }
})

server.listen(PORT, HOST, () => {
  console.log(`\n  LoverSite 本地工作台已启动`)
  console.log(`  → http://localhost:${PORT}\n`)
  console.log(`  写入目录: src/content 与 src/public/media`)
  console.log(`  保存后运行: git add -A && git commit -m "update content" && git push\n`)
})