import { decryptBytes, encryptBytes } from '~/lib/crypto'

export type ImageVisibility = 'public' | 'private'
export type ImageFolder = 'entries' | 'photos'

interface PendingImage {
  blob: Blob
  ext: string
}

export interface CompressedImage {
  blob: Blob
  ext: string
  width: number
  height: number
}

export interface UploadedImage {
  bucket: 'public-photos' | 'private-photos'
  path: string
  url: string
  markdownUrl: string
  width: number
  height: number
}

// 编辑器中尚未保存的本地图片：blob URL -> 压缩后的 Blob
const pendingImages = new Map<string, PendingImage>()

function extFromMime(type: string): string {
  if (type === 'image/webp') return 'webp'
  if (type === 'image/jpeg') return 'jpg'
  if (type === 'image/png') return 'png'
  if (type === 'image/gif') return 'gif'
  return 'bin'
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片解码失败，换一张试试'))
    img.src = url
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/** 浏览器端压缩图片：最长边 1600px，优先输出 WebP，减少流量后再上传。 */
export async function compressImage(file: File): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) throw new Error('只能上传图片文件')
  if (file.size > 20 * 1024 * 1024) throw new Error('图片太大了，请先压缩到 20MB 以内')

  if (file.type === 'image/gif') {
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImage(url)
      return { blob: file, ext: 'gif', width: img.naturalWidth, height: img.naturalHeight }
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const maxSide = 1600
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const width = Math.max(1, Math.round(img.naturalWidth * scale))
    const height = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('当前浏览器不支持图片处理')
    ctx.drawImage(img, 0, 0, width, height)

    let blob = await canvasToBlob(canvas, 'image/webp', 0.84)
    if (!blob) blob = await canvasToBlob(canvas, 'image/jpeg', 0.86)
    if (!blob) return { blob: file, ext: extFromMime(file.type), width, height }
    return { blob, ext: extFromMime(blob.type), width, height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

function sniffImageType(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png'
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  if (bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  return 'application/octet-stream'
}

export function useImages() {
  const supabase = useSupabase()

  async function uploadBlob(
    blob: Blob,
    visibility: ImageVisibility,
    key: CryptoKey | null | undefined,
    folder: ImageFolder = 'entries',
    ext = extFromMime(blob.type),
  ): Promise<UploadedImage> {
    const id = crypto.randomUUID()

    if (visibility === 'public') {
      const path = `${folder}/${id}.${ext}`
      const contentType = blob.type || 'image/webp'
      const { error } = await supabase.storage
        .from('public-photos')
        .upload(path, blob, { contentType, upsert: false })
      if (error) throw new Error(`公开图片上传失败：${error.message}`)
      const { data } = supabase.storage.from('public-photos').getPublicUrl(path)
      return {
        bucket: 'public-photos',
        path,
        url: data.publicUrl,
        markdownUrl: data.publicUrl,
        width: 0,
        height: 0,
      }
    }

    if (!key) throw new Error('私密图片需要先解锁小站密钥')
    const encrypted = await encryptBytes(await blob.arrayBuffer(), key)
    const path = `${folder}/${id}.bin`
    const { error } = await supabase.storage
      .from('private-photos')
      .upload(
        path,
        new Blob([encrypted as unknown as BlobPart], { type: 'application/octet-stream' }),
        { contentType: 'application/octet-stream', upsert: false },
      )
    if (error) throw new Error(`私密图片上传失败：${error.message}`)
    const privateUrl = `private://${path}`
    return {
      bucket: 'private-photos',
      path,
      url: privateUrl,
      markdownUrl: privateUrl,
      width: 0,
      height: 0,
    }
  }

  /** 立即压缩并上传（照片墙使用）。 */
  async function uploadImage(
    file: File,
    visibility: ImageVisibility,
    key: CryptoKey | null | undefined,
    folder: ImageFolder = 'entries',
  ): Promise<UploadedImage> {
    const compressed = await compressImage(file)
    const uploaded = await uploadBlob(compressed.blob, visibility, key, folder, compressed.ext)
    return { ...uploaded, width: compressed.width, height: compressed.height }
  }

  /** 编辑器选图后先放本地 blob URL，等保存文章时按最终公开/私密再上传。 */
  async function registerPendingImage(file: File): Promise<{ url: string; width: number; height: number }> {
    const compressed = await compressImage(file)
    const url = URL.createObjectURL(compressed.blob)
    pendingImages.set(url, { blob: compressed.blob, ext: compressed.ext })
    return { url, width: compressed.width, height: compressed.height }
  }

  function releasePendingImage(url: string) {
    if (pendingImages.has(url)) pendingImages.delete(url)
    URL.revokeObjectURL(url)
  }

  /**
   * 保存正文前，把正文里的 blob 图片上传到最终对应的桶，并替换为真实地址。
   * 上传成功但数据库保存失败时不提交清理，保留本地 blob URL 以便重试。
   */
  async function materializeImages(
    markdown: string,
    visibility: ImageVisibility,
    key: CryptoKey | null | undefined,
  ): Promise<{ body: string; commit: () => void }> {
    let result = markdown || ''
    const urls = Array.from(pendingImages.keys()).filter((url) => result.includes(url))
    const uploadedUrls: string[] = []
    for (const url of urls) {
      const pending = pendingImages.get(url)
      if (!pending) continue
      const uploaded = await uploadBlob(pending.blob, visibility, key, 'entries', pending.ext)
      result = result.split(url).join(uploaded.markdownUrl)
      uploadedUrls.push(url)
    }
    return {
      body: result,
      commit: () => {
        for (const url of uploadedUrls) {
          pendingImages.delete(url)
          URL.revokeObjectURL(url)
        }
      },
    }
  }

  async function resolvePrivateImage(path: string, key: CryptoKey): Promise<string> {
    const { data, error } = await supabase.storage.from('private-photos').download(path)
    if (error) throw new Error(`读取私密图片失败：${error.message}`)
    const plain = await decryptBytes(await data.arrayBuffer(), key)
    const type = sniffImageType(plain)
    return URL.createObjectURL(new Blob([plain as unknown as BlobPart], { type }))
  }

  return {
    uploadImage,
    uploadBlob,
    registerPendingImage,
    releasePendingImage,
    materializeImages,
    resolvePrivateImage,
  }
}