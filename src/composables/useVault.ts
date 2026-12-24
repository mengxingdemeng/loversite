import { shallowRef } from 'vue'
import { deriveVaultKey } from '~/lib/crypto'

const vaultKey = shallowRef<CryptoKey | null>(null)

export function useVault() {
  const supabase = useSupabase()

  async function unlock(passphrase: string) {
    const { data, error } = await supabase
      .from('vault_meta')
      .select('salt')
      .eq('id', 1)
      .single()
    if (error || !data?.salt) throw new Error('读取 vault_meta 失败，请先执行 SQL 迁移')
    vaultKey.value = await deriveVaultKey(passphrase, data.salt)
  }

  function lock() {
    vaultKey.value = null
  }

  return {
    key: vaultKey,
    isUnlocked: computed(() => vaultKey.value !== null),
    unlock,
    lock,
  }
}