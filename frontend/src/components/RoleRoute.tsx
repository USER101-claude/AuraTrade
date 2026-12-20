import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth, type UserProfile } from '../lib/auth'
import { Button } from './ui/Button'

export function getRoleHome(role?: UserProfile['role'] | null): string {
  if (role === 'advisor') return '/advisor'
  if (role === 'admin') return '/admin'
  return '/app'
}

export function RoleRoute({
  allowedRoles,
}: {
  allowedRoles: Array<UserProfile['role']>
}) {
  const { session, profile, loading, refreshProfile, signOut } = useAuth()
  const location = useLocation()
  const [retrying, setRetrying] = useState(false)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-4">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-gold/20 border-t-gold" />
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-ink-faint">AuraTrade</span>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-5">
        <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-ambient">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-400">Profile Unavailable</p>
          <h1 className="mt-3 font-display text-2xl font-semibold text-ink">
            Could not load your profile
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Your session is active, but we could not fetch your profile details. Please retry or sign out.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button
              disabled={retrying}
              onClick={async () => {
                setRetrying(true)
                try {
                  await refreshProfile()
                } finally {
                  setRetrying(false)
                }
              }}
            >
              {retrying ? 'Retrying…' : 'Retry'}
            </Button>
            <Button variant="outline" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={getRoleHome(profile.role)} replace />
  }

  return <Outlet />
}
