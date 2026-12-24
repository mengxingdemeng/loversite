export type EntryType = 'diary' | 'article' | 'thought'
export type Visibility = 'public' | 'private'

export interface EntryPayload {
  type: EntryType
  title: string
  body: string
  tags?: string[]
}

export interface EntryDraft extends EntryPayload {
  id?: string
  visibility: Visibility
}

export function useEntries() {
  const supabase = useSupabase()
  const { user } = useAuth()
  const { key } = useVault()
  const { materializeImages } = useImages()

  async function saveEntry(draft: EntryDraft) {
    if (!user.value) throw new Error('请先登录')
    if (draft.visibility === 'private' && !key.value) throw new Error('请先解锁小站密钥')
    const materialized = await materializeImages(draft.body, draft.visibility, key.value)
    const payload: EntryPayload = {
      type: draft.type,
      title: draft.title.trim() || '未命名',
      body: materialized.body,
      tags: draft.tags ?? [],
    }

    if (draft.visibility === 'public') {
      const { error } = await supabase.from('entries').upsert({
        ...(draft.id ? { id: draft.id } : {}),
        author_id: user.value.id,
        visibility: 'public',
        payload,
        ciphertext: null,
        iv: null,
      })
      if (error) throw error
      materialized.commit()
      return
    }

    if (!key.value) throw new Error('请先解锁小站密钥')
    const { encryptJson } = await import('~/lib/crypto')
    const { ciphertext, iv } = await encryptJson(payload, key.value)
    const { error } = await supabase.from('entries').upsert({
      ...(draft.id ? { id: draft.id } : {}),
      author_id: user.value.id,
      visibility: 'private',
      payload: null,
      ciphertext,
      iv,
    })
    if (error) throw error
    materialized.commit()
  }

  async function listPublic(limit = 6) {
    const { data, error } = await supabase
      .from('entries')
      .select('id, visibility, payload, created_at')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data ?? []
  }

  async function listMemberEntries(limit = 100) {
    if (!user.value) return []
    const { data, error } = await supabase
      .from('entries')
      .select('id, author_id, visibility, payload, ciphertext, iv, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data ?? []
  }

  return { saveEntry, listPublic, listMemberEntries }
}