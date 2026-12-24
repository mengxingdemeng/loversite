// 业务加密：PBKDF2-SHA256 派生密钥 + AES-GCM 256 加密整个 JSON
// 浏览器和 Node 20+ 都可直接用 Web Crypto API。
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toBase64(input: ArrayBuffer | Uint8Array): string {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export async function deriveVaultKey(passphrase: string, saltBase64: string): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: fromBase64(saltBase64),
      iterations: 600_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptJson(value: unknown, key: CryptoKey): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(JSON.stringify(value)),
  )
  return { ciphertext: toBase64(ciphertext), iv: toBase64(iv) }
}

export async function decryptJson<T>(ciphertext: string, iv: string, key: CryptoKey): Promise<T> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv) },
    key,
    fromBase64(ciphertext),
  )
  return JSON.parse(decoder.decode(plain)) as T
}

export function base64ToBytes(value: string): Uint8Array {
  return fromBase64(value)
}

export function bytesToBase64(bytes: Uint8Array): string {
  return toBase64(bytes)
}

// 文件/图片加密：格式为 [12 字节 IV][AES-GCM 密文]，直接作为二进制上传到私有桶。
export async function encryptBytes(
  input: ArrayBuffer | Uint8Array,
  key: CryptoKey,
): Promise<Uint8Array> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    bytes as unknown as BufferSource,
  )
  const out = new Uint8Array(12 + cipher.byteLength)
  out.set(iv, 0)
  out.set(new Uint8Array(cipher), 12)
  return out
}

export async function decryptBytes(
  input: ArrayBuffer | Uint8Array,
  key: CryptoKey,
): Promise<Uint8Array> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  if (bytes.byteLength <= 12) throw new Error('密文数据不完整')
  const iv = bytes.slice(0, 12)
  const cipher = bytes.slice(12)
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    cipher as unknown as BufferSource,
  )
  return new Uint8Array(plain)
}