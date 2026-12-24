import { decryptBytes } from '~/lib/crypto'

export type ImageVisibility = 'public' | 'private'

function sniffImageType(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return 'image/webp'
  if (bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  return 'application/octet-stream'
}

export function useImages() {
  const runtime = useRuntimeConfig()
  const base = String(runtime.app.baseURL || '/')
  const assetUrl = (path: string) => `${base.endsWith('/') ? base : `${base}/`}${path.replace(/^\/+/, '')}`

  /** 从静态 public 目录读取加密图片并解密为浏览器 Blob URL。 */
  async function resolvePrivateImage(path: string, key: CryptoKey): Promise<string> {
    const response = await fetch(assetUrl(path))
    if (!response.ok) throw new Error('读取私密图片失败')
    const plain = await decryptBytes(await response.arrayBuffer(), key)
    return URL.createObjectURL(new Blob([plain as unknown as BlobPart], { type: sniffImageType(plain) }))
  }

  return { resolvePrivateImage, assetUrl }
}