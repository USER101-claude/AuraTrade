import { motion } from 'framer-motion'
import { ArrowUpRight, BadgeCheck, CalendarCheck, Clock, Globe2, Star, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatInr, formatResponseTime, type AdvisorListItem } from '../lib/advisors'
import { Avatar, StatusPill } from './ui/Avatar'
import { Stars } from './ui/Stars'

export function ExpertCard({
  advisor,
  index = 0,
  basePath = '/experts',
}: {
  advisor: AdvisorListItem
  index?: number
  basePath?: '/experts' | '/app/experts'
}) {
  const name = advisor.full_name?.trim() || 'Advisor'
  const detailPath = `${basePath}/${encodeURIComponent(advisor.id)}`

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay: Math.min(index, 5) * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className="card-lux group relative flex flex-col overflow-hidden"
    >
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-surface-2 via-surface to-gold/10">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-30" />
        <div className="absolute inset-x-5 bottom-3 flex items-end justify-between">
          <Avatar
            src={advisor.avatar_url}
            alt={name}
            size={68}
            ring
            status={advisor.availability_status}
            className="drop-shadow-xl"
          />
          <StatusPill status={advisor.availability_status} />
        </div>
        <div className="absolute right-4 top-4 flex flex-wrap items-center justify-end gap-1.5">
          {advisor.is_demo && (
            <span className="rounded-full border border-line bg-surface/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-soft backdrop-blur">
              Demo profile
            </span>
          )}
          {advisor.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#141007]/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#f2d27e] backdrop-blur">
              <BadgeCheck size={12} /> Verified · {advisor.license_label || 'Demo Data'}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-display text-xl font-semibold tracking-tight text-ink transition-colors group-hover:text-gold">
              {name}
            </h3>
            <p className="mt-0.5 truncate text-[13px] font-medium text-ink-soft">{advisor.title}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">from</p>
            <p className="font-mono text-lg font-bold text-gold">{formatInr(advisor.consultation_price)}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {advisor.review_count === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/10 px-2.5 py-0.5 text-xs font-semibold text-gold">
              <Star size={12} /> New
            </span>
          ) : (
            <>
              <Stars rating={Number(advisor.rating_avg)} size={13} />
              <span className="text-xs font-semibold text-ink">{Number(advisor.rating_avg).toFixed(1)}</span>
              <span className="text-xs text-ink-faint">({advisor.review_count})</span>
            </>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-[12px] text-ink-soft">
          <span className="flex items-center gap-1.5">
            <TrendingUp size={13} className="text-gold" /> {advisor.years_experience} yrs experience
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarCheck size={13} className="text-gold" /> {advisor.consultation_count.toLocaleString()} calls
          </span>
          <span className="flex items-center gap-1.5 truncate">
            <Globe2 size={13} className="shrink-0 text-gold" />
            <span className="truncate">{advisor.languages.join(', ') || '—'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={13} className="text-gold" /> {formatResponseTime(advisor.response_time_minutes)}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {advisor.expertise.slice(0, 3).map((t) => (
            <span
              key={t}
              className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-ink-soft"
            >
              {t}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2 pt-5">
          <button
            type="button"
            disabled
            className="flex h-11 flex-1 cursor-not-allowed items-center justify-center rounded-full border border-line bg-surface-2 text-sm font-semibold text-ink-faint"
          >
            Booking opens soon
          </button>
          <Link
            to={detailPath}
            aria-label={`View ${name}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink-soft transition-colors hover:border-gold/60 hover:text-gold"
          >
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </motion.article>
  )
}
