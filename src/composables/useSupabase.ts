import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

export function useSupabase(): SupabaseClient {
  if (client) return client
  const config = useRuntimeConfig()
  const url = config.public.supabaseUrl as string
  const key = config.public.supabaseKey as string
  if (!url || !key) {
    throw new Error('缺少 Supabase 配置：请检查 .env.local 中的 NUXT_PUBLIC_SUPABASE_URL 和 PUBLISHABLE_KEY')
  }
  client = createClient(url, key)
  return client
}