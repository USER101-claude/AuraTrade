import { apiFetch } from './api'

export type AvailabilityStatus = 'online' | 'busy' | 'away'
export type AdvisorCategory = 'options' | 'value' | 'technical' | 'macro' | 'risk' | 'psych' | 'ipo'
export type AdvisorPriceBucket = 'any' | 'low' | 'mid' | 'high'
export type AdvisorSort = 'rating' | 'price' | 'consultations'

export type AdvisorListItem = {
  id: string
  full_name: string | null
  avatar_url: string | null
  title: string
  expertise: string[]
  years_experience: number
  bio: string
  verified: boolean
  license_label: string
  availability_status: AvailabilityStatus
  languages: string[]
  markets: string[]
  response_time_minutes: number
  consultation_price: number
  rating_avg: number
  review_count: number
  consultation_count: number
  is_demo: boolean
}

export type AdvisorDetail = AdvisorListItem & {
  education: string
  certifications: string[]
  demo_license_no: string
  updated_at?: string
}

export type AdvisorSelf = AdvisorDetail & {
  user_id: string
  created_at?: string
}

export type AdvisorQueryParams = {
  search?: string
  category?: AdvisorCategory | 'all'
  price?: AdvisorPriceBucket
  onlineOnly?: boolean
  sort?: AdvisorSort
  page?: number
  limit?: number
}

export type AdvisorListResponse = {
  items: AdvisorListItem[]
  total: number
  page: number
  limit: number
}

export type UpdateAdvisorInput = {
  title: string
  expertise: string[]
  years_experience: number
  bio: string
  languages: string[]
  education: string
  certifications: string[]
  markets: string[]
  response_time_minutes: number
  consultation_price: number
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatInr(amount: number): string {
  return inrFormatter.format(amount)
}

export function formatResponseTime(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—'
  if (minutes < 60) return `~${Math.round(minutes)} min`
  if (minutes < 1440) {
    const hrs = Math.round(minutes / 60)
    return `~${hrs} hr${hrs === 1 ? '' : 's'}`
  }
  const days = Math.round(minutes / 1440)
  return `~${days} day${days === 1 ? '' : 's'}`
}

export async function listAdvisors(
  params: AdvisorQueryParams = {},
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AdvisorListResponse> {
  const qs = new URLSearchParams()
  const trimmedSearch = params.search?.trim()
  if (trimmedSearch) qs.set('search', trimmedSearch)
  if (params.category && params.category !== 'all') qs.set('category', params.category)
  if (params.price && params.price !== 'any') qs.set('price', params.price)
  if (params.onlineOnly) qs.set('onlineOnly', 'true')
  if (params.sort) qs.set('sort', params.sort)
  if (params.page) qs.set('page', String(params.page))
  if (params.limit) qs.set('limit', String(params.limit))

  const query = qs.toString()
  return apiFetch<AdvisorListResponse>(`/api/v1/advisors${query ? `?${query}` : ''}`, {
    auth: false,
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  })
}

export async function getAdvisorById(
  id: string,
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AdvisorDetail> {
  return apiFetch<AdvisorDetail>(`/api/v1/advisors/${encodeURIComponent(id)}`, {
    auth: false,
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  })
}

export async function getMyAdvisorProfile(): Promise<{ advisor: AdvisorSelf }> {
  return apiFetch<{ advisor: AdvisorSelf }>('/api/v1/advisors/me')
}

export async function updateMyAdvisorProfile(
  payload: UpdateAdvisorInput,
): Promise<{ advisor: AdvisorSelf }> {
  return apiFetch<{ advisor: AdvisorSelf }>('/api/v1/advisors/me', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function updateMyAdvisorStatus(
  availability_status: AvailabilityStatus,
): Promise<{ advisor: { id: string; availability_status: AvailabilityStatus } }> {
  return apiFetch('/api/v1/advisors/me/status', {
    method: 'PATCH',
    body: JSON.stringify({ availability_status }),
  })
}
