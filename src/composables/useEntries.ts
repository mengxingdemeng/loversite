import entriesData from '~/content/entries.json'

export type EntryType = 'diary' | 'article' | 'thought'
export type Visibility = 'public' | 'private'

export interface EntryPayload {
  type: EntryType
  title: string
  body: string
  tags?: string[]
}

export interface StaticEntry {
  id: string
  type?: EntryType
  title?: string
  body?: string
  visibility: Visibility
  author?: string
  createdAt: string
  updatedAt?: string
  payload?: EntryPayload
  ciphertext?: string
  iv?: string
}

const entries = (entriesData.entries || []) as StaticEntry[]

function normalizedEntry(entry: StaticEntry): StaticEntry {
  // 兼容老格式（payload 包裹）与新静态格式（顶层字段）
  if (entry.payload) {
    return {
      ...entry,
      type: entry.payload.type,
      title: entry.payload.title,
      body: entry.payload.body,
    }
  }
  return entry
}

function sorted(list: StaticEntry[]) {
  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export function useEntries() {
  async function listPublic(limit = 6) {
    return sorted(entries.map(normalizedEntry).filter((entry) => entry.visibility === 'public')).slice(0, limit)
  }

  async function listAll(limit = 200) {
    return sorted(entries.map(normalizedEntry)).slice(0, limit)
  }

  // 兼容旧调用名
  const listMemberEntries = listAll

  function getVaultSalt(): string {
    return (entriesData.vault?.salt as string) || ''
  }

  function getVaultVerifier(): { ciphertext: string; iv: string } | null {
    const verifier = (entriesData.vault as any)?.verifier
    return verifier?.ciphertext && verifier?.iv ? verifier : null
  }

  return { listPublic, listAll, listMemberEntries, getVaultSalt, getVaultVerifier }
}