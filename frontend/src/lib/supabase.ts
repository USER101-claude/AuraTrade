import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js'

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

function validateSupabaseEnv(): string | null {
  const issues: string[] = []

  if (!rawSupabaseUrl) {
    issues.push('VITE_SUPABASE_URL is missing')
  } else if (
    rawSupabaseUrl.includes('your-project-ref') ||
    rawSupabaseUrl.includes('placeholder')
  ) {
    issues.push('VITE_SUPABASE_URL is still set to a placeholder value')
  } else {
    try {
      const parsed = new URL(rawSupabaseUrl)
      if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') {
        issues.push('VITE_SUPABASE_URL must use https://')
      }
    } catch {
      issues.push('VITE_SUPABASE_URL is not a valid URL')
    }
  }

  if (!rawSupabaseAnonKey) {
    issues.push('VITE_SUPABASE_ANON_KEY is missing')
  } else if (
    rawSupabaseAnonKey === 'your-supabase-anon-key' ||
    rawSupabaseAnonKey.includes('placeholder')
  ) {
    issues.push('VITE_SUPABASE_ANON_KEY is still set to a placeholder value')
  }

  if (issues.length === 0) return null

  return `${issues.join('; ')}. Add valid values to frontend/.env (or your hosting environment variables) and restart the dev server.`
}

export const supabaseConfigError: string | null = validateSupabaseEnv()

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

export const supabase: SupabaseClient | null = supabaseConfigError
  ? null
  : createClient(rawSupabaseUrl!, rawSupabaseAnonKey!, {
      auth: {
        storage: authStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })

export function safeAvatarUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' ? parsed.toString() : undefined
  } catch {
    return undefined
  }
}
