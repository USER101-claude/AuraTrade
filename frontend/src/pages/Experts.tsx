import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ExpertCard } from '../components/ExpertCard'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import {
  listAdvisors,
  type AdvisorCategory,
  type AdvisorListItem,
  type AdvisorPriceBucket,
  type AdvisorSort,
} from '../lib/advisors'

const CATS: Array<{ id: 'all' | AdvisorCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'options', label: 'Options & F&O' },
  { id: 'value', label: 'Value Investing' },
  { id: 'technical', label: 'Technical Analysis' },
  { id: 'macro', label: 'Global Macro' },
  { id: 'risk', label: 'Risk Management' },
  { id: 'psych', label: 'Psychology & Discipline' },
  { id: 'ipo', label: 'IPO & FinTech' },
]

const PRICE_RANGES: Array<{ id: AdvisorPriceBucket; label: string }> = [
  { id: 'any', label: 'Any price' },
  { id: 'low', label: 'Under 500' },
  { id: 'mid', label: '500 to 1500' },
  { id: 'high', label: 'Over 1500' },
]

const PAGE_LIMIT = 12

export default function Experts() {
  const location = useLocation()
  const basePath = location.pathname.startsWith('/app') ? '/app/experts' : '/experts'

  const [queryInput, setQueryInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [cat, setCat] = useState<'all' | AdvisorCategory>('all')
  const [price, setPrice] = useState<AdvisorPriceBucket>('any')
  const [onlineOnly, setOnlineOnly] = useState(false)
  const [sort, setSort] = useState<AdvisorSort>('rating')

  const [items, setItems] = useState<AdvisorListItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const requestCounter = useRef(0)
  const activeController = useRef<AbortController | null>(null)

  // 350 ms debounce for search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(queryInput.trim())
    }, 350)
    return () => clearTimeout(timer)
  }, [queryInput])

  const fetchPage = useCallback(
    async (targetPage: number, append: boolean) => {
      activeController.current?.abort()
      const controller = new AbortController()
      activeController.current = controller
      const currentRequestId = ++requestCounter.current

      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setItems([])
      }
      setErrorMsg(null)

      try {
        const res = await listAdvisors(
          {
            search: debouncedQuery || undefined,
            category: cat,
            price,
            onlineOnly,
            sort,
            page: targetPage,
            limit: PAGE_LIMIT,
          },
          { signal: controller.signal },
        )

        if (currentRequestId !== requestCounter.current) return

        setTotal(res.total)
        setPage(res.page)
        setItems((prev) => {
          if (!append) return res.items
          const seen = new Set(prev.map((a) => a.id))
          const merged = [...prev]
          for (const next of res.items) {
            if (!seen.has(next.id)) {
              seen.add(next.id)
              merged.push(next)
            }
          }
          return merged
        })
      } catch (err) {
        if (controller.signal.aborted || currentRequestId !== requestCounter.current) return
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load advisors.')
      } finally {
        if (currentRequestId === requestCounter.current) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [debouncedQuery, cat, price, onlineOnly, sort],
  )

  useEffect(() => {
    setPage(1)
    void fetchPage(1, false)
    return () => {
      activeController.current?.abort()
    }
  }, [fetchPage])

  const hasFilters = Boolean(queryInput || cat !== 'all' || price !== 'any' || onlineOnly)
  const canLoadMore = items.length < total

  return (
    <div className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
      <Reveal>
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-gold">
          Advisor network
        </span>
      </Reveal>
      <Reveal delay={0.08}>
        <h1 className="mt-5 max-w-2xl font-display text-5xl font-semibold leading-[1.05] tracking-tight text-ink">
          Choose your <em className="gold-text italic">guide</em> into the market
        </h1>
      </Reveal>
      <Reveal delay={0.16}>
        <p className="mt-4 max-w-xl text-ink-soft">
          Verified professionals across every style — filter by specialty, budget and availability.
        </p>
      </Reveal>

      {/* Filter bar */}
      <Reveal delay={0.2}>
        <div className="mt-10 flex flex-col gap-3 rounded-3xl border border-line bg-surface/70 p-4 backdrop-blur lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              value={queryInput}
              maxLength={80}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search by name, skill or market…"
              className="h-12 w-full rounded-2xl border border-line bg-surface-2 pl-11 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-gold/60 focus:outline-none focus:ring-4 focus:ring-gold/10"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as AdvisorSort)}
              className="h-12 rounded-2xl border border-line bg-surface-2 px-4 text-sm text-ink focus:border-gold/60 focus:outline-none"
            >
              <option value="rating">Top rated</option>
              <option value="price">Price low → high</option>
              <option value="consultations">Most consulted</option>
            </select>
            <select
              value={price}
              onChange={(e) => setPrice(e.target.value as AdvisorPriceBucket)}
              className="h-12 rounded-2xl border border-line bg-surface-2 px-4 text-sm text-ink focus:border-gold/60 focus:outline-none"
            >
              {PRICE_RANGES.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <label
              className={`flex h-12 cursor-pointer items-center gap-2 rounded-2xl border px-4 text-sm font-medium transition-all ${
                onlineOnly ? 'border-gold/60 bg-gold/10 text-gold' : 'border-line bg-surface-2 text-ink-soft'
              }`}
            >
              <input
                type="checkbox"
                checked={onlineOnly}
                onChange={(e) => setOnlineOnly(e.target.checked)}
                className="sr-only"
              />
              <span className={`h-2 w-2 rounded-full ${onlineOnly ? 'bg-gold animate-pulse-dot' : 'bg-ink-faint/50'}`} />
              Available now
            </label>
          </div>
        </div>
      </Reveal>

      {/* Category chips */}
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1 hide-scroll">
        {CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            aria-pressed={cat === c.id}
            className={`relative shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium transition-all ${
              cat === c.id
                ? 'border-transparent bg-gradient-to-br from-gold-strong via-gold to-[#a8791a] text-[#141007]'
                : 'border-line bg-surface text-ink-soft hover:border-gold/50 hover:text-gold'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Results header */}
      <div className="mt-8 flex items-center justify-between">
        <p className="text-sm text-ink-soft">
          {loading ? (
            'Loading advisors…'
          ) : (
            <>
              Showing <span className="font-semibold text-ink">{items.length}</span> of {total} advisors
            </>
          )}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQueryInput('')
              setDebouncedQuery('')
              setCat('all')
              setPrice('any')
              setOnlineOnly(false)
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-faint hover:text-gold"
          >
            <X size={13} /> Clear filters
          </button>
        )}
      </div>

      {errorMsg ? (
        <div className="mt-10 flex flex-col items-center rounded-[2rem] border border-rose-500/30 bg-rose-500/5 py-16 text-center">
          <h3 className="font-display text-2xl font-semibold text-ink">Unable to load advisors</h3>
          <p className="mt-2 max-w-md text-sm text-ink-soft">{errorMsg}</p>
          <Button className="mt-6" onClick={() => void fetchPage(1, false)}>
            Retry
          </Button>
        </div>
      ) : loading ? (
        <div className="mt-6 grid gap-6 pb-10 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[420px] animate-pulse rounded-3xl border border-line bg-surface" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[2rem] border border-dashed border-line-strong py-24 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gold/10 text-gold">
            <SlidersHorizontal size={26} />
          </span>
          <h3 className="mt-5 font-display text-2xl font-semibold text-ink">No advisors match</h3>
          <p className="mt-2 max-w-sm text-sm text-ink-soft">
            Try widening your budget or removing the availability filter.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 pb-8 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((a, i) => (
              <ExpertCard key={a.id} advisor={a} index={i} basePath={basePath} />
            ))}
          </div>
          {canLoadMore && (
            <div className="flex justify-center pb-14">
              <Button
                variant="outline"
                size="lg"
                disabled={loadingMore}
                onClick={() => void fetchPage(page + 1, true)}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
