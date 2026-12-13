import type { UserProfile } from './auth'

export function displayName(
  profile: Pick<UserProfile, 'full_name'> | null | undefined,
  email?: string | null,
): string {
  const fullName = profile?.full_name?.trim()
  if (fullName) return fullName

  const trimmedEmail = email?.trim()
  if (trimmedEmail) {
    const localPart = trimmedEmail.split('@')[0]?.trim()
    if (localPart) return localPart
  }

  return 'User'
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

export function planLabel(plan?: UserProfile['plan'] | null): string {
  return plan === 'premium' ? 'Premium Member' : 'Free Member'
}
