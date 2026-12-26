import { supabase, supabaseConfigError } from './supabase'

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? 'http://localhost:4000'

export type ApiFetchOptions = RequestInit & {
  auth?: boolean
  timeoutMs?: number
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiFetch<T = unknown>(path: string, init: ApiFetchOptions = {}): Promise<T> {
  const { auth = true, timeoutMs, signal, ...fetchInit } = init
  const headers = new Headers(fetchInit.headers)

  if (auth) {
    if (!supabase) {
      throw new Error(supabaseConfigError ?? 'Supabase client is not configured.')
    }
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined
  let combinedSignal = signal ?? undefined
  if (typeof timeoutMs === 'number' && timeoutMs > 0) {
    const controller = new AbortController()
    timeoutId = setTimeout(() => controller.abort(), timeoutMs)
    if (signal) {
      if (signal.aborted) {
        controller.abort()
      } else {
        signal.addEventListener('abort', () => controller.abort(), { once: true })
      }
    }
    combinedSignal = controller.signal
  }

  try {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      ...fetchInit,
      headers,
      signal: combinedSignal,
      credentials: auth ? 'include' : 'omit',
    })

    const contentType = response.headers.get('content-type') ?? ''
    const payload = contentType.includes('application/json')
      ? await response.json()
      : await response.text()

    if (!response.ok) {
      const message =
        typeof payload === 'object' && payload !== null && 'error' in payload
          ? String((payload as { error: unknown }).error)
          : `Request failed with status ${response.status}`
      throw new ApiError(message, response.status)
    }

    return payload as T
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}
