import { shallowRef } from 'vue'
import { deriveVaultKey, decryptJson } from '~/lib/crypto'
import { useEntries } from '~/composables/useEntries'

const vaultKey = shallowRef<CryptoKey | null>(null)

export function useVault() {
  const { getVaultSalt, getVaultVerifier } = useEntries()

  async function unlock(passphrase: string) {
    const salt = getVaultSalt()
    if (!salt) throw new Error('缺少 vault salt，请检查 src/content/entries.json')
    const key = await deriveVaultKey(passphrase, salt)
    const verifier = getVaultVerifier()
    if (verifier) {
      try {
        const check = await decryptJson<any>(verifier.ciphertext, verifier.iv, key)
        if (check?.mark !== 'loversite-vault') throw new Error('mismatch')
      } catch {
        throw new Error('小站密钥不对')
      }
    }
    vaultKey.value = key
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