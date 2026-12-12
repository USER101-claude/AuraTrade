import { createClient, type SupportedStorage } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables.')
}

const REMEMBER_ME_KEY = 'auratrade-remember-me'

export function setRememberMePreference(remember: boolean) {
  window.localStorage.setItem(REMEMBER_ME_KEY, remember ? 'true' : 'false')
  if (!remember) {
    // Clear any previously persisted Supabase auth tokens from localStorage
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        window.localStorage.removeItem(key)
      }
    }
  }
}

function getActiveStorage(): Storage {
  const pref = window.localStorage.getItem(REMEMBER_ME_KEY)
  return pref === 'false' ? window.sessionStorage : window.localStorage
}

const authStorage: SupportedStorage = {
  getItem: (key) => {
    return getActiveStorage().getItem(key) ?? window.sessionStorage.getItem(key)
  },
  setItem: (key, value) => {
    getActiveStorage().setItem(key, value)
  },
  removeItem: (key) => {
    window.localStorage.removeItem(key)
    window.sessionStorage.removeItem(key)
  },
}

export const supabase = createClient(
  supabaseUrl ?? 'https://placeholder.supabase.co',
  supabaseAnonKey ?? 'placeholder-anon-key',
  {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)

export function safeAvatarUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' ? parsed.toString() : undefined
  } catch {
    return undefined
  }
}
