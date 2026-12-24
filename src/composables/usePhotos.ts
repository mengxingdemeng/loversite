import photosData from '~/content/photos.json'

export interface PhotoRow {
  id: string
  visibility: 'public' | 'private'
  caption: string
  path: string
  width: number | null
  height: number | null
  author?: string
  createdAt: string
}

export interface PhotoView extends PhotoRow {
  url: string
  locked: boolean
}

const rows = (photosData.photos || []) as PhotoRow[]

export function usePhotos() {
  const { resolvePrivateImage, assetUrl } = useImages()

  async function listPhotos(limit = 100): Promise<PhotoRow[]> {
    return [...rows]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit)
  }

  async function resolvePhoto(
    row: PhotoRow,
    key: CryptoKey | null | undefined,
  ): Promise<{ url: string; locked: boolean }> {
    if (row.visibility === 'public') {
      return { url: assetUrl(row.path), locked: false }
    }
    if (!key) return { url: '', locked: true }
    try {
      return { url: await resolvePrivateImage(row.path, key), locked: false }
    } catch {
      return { url: '', locked: true }
    }
  }

  return { listPhotos, resolvePhoto }
}