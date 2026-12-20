import { BadgeCheck, CalendarCheck2, Clock } from 'lucide-react'
import { Reveal } from '../components/ui/Reveal'
import { useAuth } from '../lib/auth'
import { displayName } from '../lib/userDisplay'

export default function AdvisorDashboard() {
  const { user, profile } = useAuth()
  const name = displayName(profile, user?.email)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Reveal>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold">
                <BadgeCheck size={13} /> Verified (Demo Data)
              </span>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mt-3 font-display text-3xl font-semibold text-ink md:text-4xl">
              Welcome, <em className="gold-text italic">{name}</em>
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-1.5 text-sm text-ink-soft">
              Your advisor workspace is active. Manage upcoming consultations and availability here.
            </p>
          </Reveal>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Reveal delay={0.08}>
          <section className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gold/10 text-gold">
                <CalendarCheck2 size={18} />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">Upcoming bookings</h2>
                <p className="text-xs text-ink-faint">Client sessions &amp; video links</p>
              </div>
            </div>
            <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface-2 p-8 text-center">
              <p className="text-sm font-semibold text-ink">Coming soon</p>
              <p className="mt-1 text-xs text-ink-soft">
                Booked client consultations will appear here in the next phase.
              </p>
            </div>
          </section>
        </Reveal>

        <Reveal delay={0.12}>
          <section className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gold/10 text-gold">
                <Clock size={18} />
              </span>
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">Availability</h2>
                <p className="text-xs text-ink-faint">Weekly slots &amp; consultation pricing</p>
              </div>
            </div>
            <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface-2 p-8 text-center">
              <p className="text-sm font-semibold text-ink">Coming soon</p>
              <p className="mt-1 text-xs text-ink-soft">
                Slot scheduling and availability controls will be enabled here soon.
              </p>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  )
}
