import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigError } from './supabase'

export type UserProfile = {
  id: string
  full_name: string
  avatar_url: string | null
  location: string
  bio: string
  phone: string | null
  phone_verified: boolean
  notify_email: boolean
  notify_sms: boolean
  plan: 'free' | 'premium'
  role: 'client' | 'advisor' | 'admin'
  created_at: string
}

type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<UserProfile | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    if (!supabase) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, location, bio, phone, phone_verified, notify_email, notify_sms, plan, role, created_at')
      .eq('id', userId)
      .single()

    if (error) {
      setProfile(null)
      return null
    }
    const loaded = data as UserProfile
    setProfile(loaded)
    return loaded
  }, [])

  const userId = session?.user?.id

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    if (!supabase) return null
    const targetId = userId ?? (await supabase.auth.getUser()).data.user?.id
    if (!targetId) {
      setProfile(null)
      return null
    }
    return loadProfile(targetId)
  }, [userId, loadProfile])

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      if (data.session?.user?.id) {
        await loadProfile(data.session.user.id)
      }
      if (active) setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (nextSession?.user?.id) {
        await loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
      if (active) setLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setProfile(null)
  }, [])

  if (supabaseConfigError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-5 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-rose-500/40 bg-surface p-8 shadow-ambient">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-400">Configuration Error</p>
          <h1 className="mt-3 font-display text-2xl font-semibold text-ink">
            Supabase environment variables are not configured
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{supabaseConfigError}</p>
          <div className="mt-5 rounded-2xl border border-line bg-surface-2 p-4 font-mono text-xs text-ink-soft">
            <p>VITE_SUPABASE_URL=https://&lt;your-project-ref&gt;.supabase.co</p>
            <p className="mt-1">VITE_SUPABASE_ANON_KEY=&lt;your-anon-key&gt;</p>
            <p className="mt-1">VITE_API_URL=http://localhost:4000</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
