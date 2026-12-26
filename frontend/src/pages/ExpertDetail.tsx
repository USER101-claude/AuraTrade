import {
  ArrowLeft, BadgeCheck, Clock, Globe2, GraduationCap,
  ShieldCheck, Star, TrendingUp, Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Avatar, StatusPill } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { Stars } from '../components/ui/Stars'
import {
  formatInr,
  formatResponseTime,
  getAdvisorById,
  type AdvisorDetail,
} from '../lib/advisors'

export default function ExpertDetail() {
  const { id } = useParams()
  const location = useLocation()
  const backPath = location.pathname.startsWith('/app') ? '/app/experts' : '/experts'

  const [advisor, setAdvisor] = useState<AdvisorDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!id) {
      setNotFound(true)
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setNotFound(false)

    getAdvisorById(id, { signal: controller.signal })
      .then((data) => {
        setAdvisor(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAdvisor(null)
          setNotFound(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [id])

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 pt-28 md:px-8">
        <div className="h-72 animate-pulse rounded-[2rem] border border-line bg-surface" />
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface" />
        </div>
      </div>
    )
  }

  if (notFound || !advisor) {
    return (
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-5 text-center">
        <p className="font-display text-4xl font-semibold text-ink">Advisor not found</p>
        <p className="mt-2 text-sm text-ink-soft">
          This profile may not exist or is not currently listed in the directory.
        </p>
        <Button to={backPath} className="mt-6">
          Back to network
        </Button>
      </div>
    )
  }

  const name = advisor.full_name?.trim() || 'Advisor'

  return (
    <div className="mx-auto max-w-7xl px-5 pb-16 pt-28 md:px-8">
      <Reveal>
        <Link to={backPath} className="inline-flex items-center gap-1.5 text-sm text-ink-faint transition-colors hover:text-gold">
          <ArrowLeft size={15} /> Back to all advisors
        </Link>
      </Reveal>

      {/* Hero */}
      <div className="mt-6 overflow-hidden rounded-[2rem] border border-line bg-surface">
        <div className="relative h-48 bg-gradient-to-br from-surface-2 via-surface to-gold/15 md:h-56">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-35" />
        </div>
        <div className="relative px-6 pb-8 md:px-10">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-wrap items-end gap-5">
              <Avatar
                src={advisor.avatar_url}
                alt={name}
                size={120}
                status={advisor.availability_status}
                ring
                className="drop-shadow-2xl"
              />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-4xl font-semibold tracking-tight text-ink md:text-5xl">
                    {name}
                  </h1>
                  {advisor.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/12 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-gold">
                      <BadgeCheck size={13} /> Verified · {advisor.license_label || 'Demo Data'}
                    </span>
                  )}
                  {advisor.is_demo && (
                    <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                      Demo profile
                    </span>
                  )}
                  <StatusPill status={advisor.availability_status} />
                </div>
                <p className="mt-1.5 text-base font-medium text-ink-soft">{advisor.title}</p>
              </div>
            </div>
            <div className="pb-1 text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Consultation fee</p>
              <p className="font-mono text-3xl font-bold text-gold">{formatInr(advisor.consultation_price)}</p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <TrendingUp size={13} className="text-gold" /> Experience
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">{advisor.years_experience} yrs</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <Users size={13} className="text-gold" /> Consultations
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">
                {advisor.consultation_count.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <Star size={13} className="text-gold" /> Rating
              </p>
              {advisor.review_count === 0 ? (
                <p className="mt-1 font-mono text-xl font-bold text-gold">New</p>
              ) : (
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-xl font-bold text-ink">
                    {Number(advisor.rating_avg).toFixed(1)}
                  </span>
                  <Stars rating={Number(advisor.rating_avg)} size={13} />
                </div>
              )}
            </div>
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                <Clock size={13} className="text-gold" /> Response time
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">
                {formatResponseTime(advisor.response_time_minutes)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="font-display text-2xl font-semibold text-ink">About</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{advisor.bio}</p>

            <div className="mt-6 flex flex-wrap gap-2">
              {advisor.expertise.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-medium text-gold"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="font-display text-2xl font-semibold text-ink">Credentials &amp; Focus</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">
                  <GraduationCap size={14} className="text-gold" /> Education
                </p>
                <p className="mt-2 text-sm text-ink-soft">{advisor.education || 'Not provided'}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">
                  <ShieldCheck size={14} className="text-gold" /> License ({advisor.license_label || 'Demo Data'})
                </p>
                <p className="mt-2 font-mono text-sm text-ink">{advisor.demo_license_no}</p>
                <p className="mt-1 text-[11px] text-ink-faint">
                  Demo Data: fictional identifier for this project.
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-faint">
                  <Globe2 size={14} className="text-gold" /> Languages
                </p>
                <p className="mt-2 text-sm text-ink-soft">{advisor.languages.join(', ') || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Markets</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {advisor.markets.length > 0 ? (
                    advisor.markets.map((m) => (
                      <span key={m} className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs text-ink-soft">
                        {m}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-ink-soft">—</span>
                  )}
                </div>
              </div>
            </div>

            {advisor.certifications.length > 0 && (
              <div className="mt-6 border-t border-line pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Certifications</p>
                <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
                  {advisor.certifications.map((c) => (
                    <li key={c} className="flex items-center gap-2">
                      <BadgeCheck size={14} className="shrink-0 text-gold" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="font-display text-2xl font-semibold text-ink">Reviews</h2>
            <p className="mt-3 text-sm text-ink-soft">No reviews yet</p>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <h3 className="font-display text-xl font-semibold text-ink">Book a consultation</h3>
            <p className="mt-2 text-sm text-ink-soft">
              1:1 video session at{' '}
              <span className="font-mono font-semibold text-gold">{formatInr(advisor.consultation_price)}</span>.
            </p>
            <button
              type="button"
              disabled
              className="mt-5 flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full border border-line bg-surface-2 text-sm font-semibold text-ink-faint"
            >
              Booking opens soon
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
