import type { ImageVisibility } from '~/composables/useImages'

export interface PhotoRow {
  id: string
  author_id: string
  visibility: ImageVisibility
  caption: string
  storage_path: string
  width: number | null
  height: number | null
  taken_at: string | null
  created_at: string
}

export interface PhotoView extends PhotoRow {
  url: string
  locked: boolean
}

export function usePhotos() {
  const supabase = useSupabase()
  const { uploadImage, resolvePrivateImage } = useImages()

  async function listPhotos(limit = 100): Promise<PhotoRow[]> {
    const { data, error } = await supabase
      .from('photos')
      .select('id, author_id, visibility, caption, storage_path, width, height, taken_at, created_at')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return (data ?? []) as PhotoRow[]
  }

  async function addPhoto(
    file: File,
    visibility: ImageVisibility,
    caption: string,
    key: CryptoKey | null | undefined,
  ): Promise<PhotoRow> {
    const uploaded = await uploadImage(file, visibility, key, 'photos')
    const { data, error } = await supabase
      .from('photos')
      .insert({
        visibility,
        caption: caption.trim(),
        storage_path: uploaded.path,
        width: uploaded.width || null,
        height: uploaded.height || null,
      })
      .select('id, author_id, visibility, caption, storage_path, width, height, taken_at, created_at')
      .single()
    if (error) {
      // 元数据写入失败时，把刚上传的文件也清理掉，避免产生孤儿文件。
      try {
        await supabase.storage.from(uploaded.bucket).remove([uploaded.path])
      } catch {
        // 清理失败不覆盖原始错误
      }
      throw error
    }
    return data as PhotoRow
  }

  async function deletePhoto(photo: PhotoRow | PhotoView): Promise<void> {
    const bucket = photo.visibility === 'public' ? 'public-photos' : 'private-photos'
    const { error: storageError } = await supabase.storage.from(bucket).remove([photo.storage_path])
    if (storageError) throw storageError
    const { error } = await supabase.from('photos').delete().eq('id', photo.id)
    if (error) throw error
  }

  async function resolvePhoto(
    row: PhotoRow,
    key: CryptoKey | null | undefined,
  ): Promise<{ url: string; locked: boolean }> {
    if (row.visibility === 'public') {
      const { data } = supabase.storage.from('public-photos').getPublicUrl(row.storage_path)
      return { url: data.publicUrl, locked: false }
    }
    if (!key) return { url: '', locked: true }
    try {
      return { url: await resolvePrivateImage(row.storage_path, key), locked: false }
    } catch {
      return { url: '', locked: true }
    }
  }

  return { listPhotos, addPhoto, deletePhoto, resolvePhoto }
}