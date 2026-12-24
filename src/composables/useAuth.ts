import type { User } from '@supabase/supabase-js'

const user = ref<User | null>(null)
const loading = ref(true)
let listenerBound = false

export function useAuth() {
  const supabase = useSupabase()

  async function init() {
    if (!listenerBound) {
      listenerBound = true
      const { data } = await supabase.auth.getSession()
      user.value = data.session?.user ?? null
      loading.value = false
      supabase.auth.onAuthStateChange((_event, session) => {
        user.value = session?.user ?? null
        loading.value = false
      })
    } else {
      const { data } = await supabase.auth.getSession()
      user.value = data.session?.user ?? null
      loading.value = false
    }
  }

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
  }

  async function signOut() {
    await supabase.auth.signOut()
    user.value = null
  }

  return { user, loading, init, signIn, signOut }
}