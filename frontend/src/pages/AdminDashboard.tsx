import { Check, Mail, ShieldCheck, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../components/Toast'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { apiFetch } from '../lib/api'

type AdminApplication = {
  id: string
  user_id: string
  title: string
  expertise: string[]
  years_experience: number
  bio: string
  demo_license_no: string
  license_label: string
  status: 'pending' | 'approved' | 'rejected'
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  applicant?: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

const STATUS_FILTERS: Array<'all' | 'pending' | 'approved' | 'rejected'> = [
  'all',
  'pending',
  'approved',
  'rejected',
]

export default function AdminDashboard() {
  const { push } = useToast()

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [applications, setApplications] = useState<AdminApplication[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  const [pendingConfirm, setPendingConfirm] = useState<{
    id: string
    decision: 'approved' | 'rejected'
  } | null>(null)
  const [submittingId, setSubmittingId] = useState<string | null>(null)

  const [emailSubject, setEmailSubject] = useState('AuraTrade Admin Test Email')
  const [emailText, setEmailText] = useState('This is a plain-text test email from AuraTrade.')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailResult, setEmailResult] = useState<string | null>(null)

  const fetchApplications = useCallback(async () => {
    setLoadingList(true)
    setListError(null)
    try {
      const qs = statusFilter === 'all' ? '' : `?status=${statusFilter}`
      const res = await apiFetch<{ applications: AdminApplication[] }>(`/api/v1/admin/applications${qs}`)
      setApplications(res.applications ?? [])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load applications.'
      setListError(msg)
    } finally {
      setLoadingList(false)
    }
  }, [statusFilter])

  useEffect(() => {
    void fetchApplications()
  }, [fetchApplications])

  const submitDecision = async (id: string, decision: 'approved' | 'rejected') => {
    setSubmittingId(id)
    try {
      await apiFetch(`/api/v1/admin/applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      })
      setPendingConfirm(null)
      push('success', `Application ${decision}`, 'Refreshing applications list.')
      await fetchApplications()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Review action failed.'
      push('error', 'Action failed', msg)
      setPendingConfirm(null)
    } finally {
      setSubmittingId(null)
    }
  }

  const handleTestEmail = async (e: FormEvent) => {
    e.preventDefault()
    setEmailResult(null)
    setSendingEmail(true)
    try {
      const res = await apiFetch<{ sent: boolean; reason?: string; provider?: string }>(
        '/api/v1/admin/notify/test-email',
        {
          method: 'POST',
          body: JSON.stringify({
            subject: emailSubject.trim(),
            text: emailText.trim(),
          }),
        },
      )
      if (res.sent) {
        const msg = `Test email sent via ${res.provider ?? 'configured provider'}.`
        setEmailResult(msg)
        push('success', 'Test email sent', msg)
      } else {
        const msg = `Email not sent (${res.reason ?? 'not_configured'}).`
        setEmailResult(msg)
        push('info', 'Email skipped', msg)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send test email.'
      setEmailResult(msg)
      push('error', 'Test email failed', msg)
    } finally {
      setSendingEmail(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-gold">
            <ShieldCheck size={13} /> Admin Console
          </span>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="mt-4 font-display text-4xl font-semibold text-ink">Advisor Applications</h1>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-2 text-sm text-ink-soft">
            Review advisor onboarding requests and verify system notifications.
          </p>
        </Reveal>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-full border px-4 py-2 text-xs font-semibold capitalize transition-colors ${
              statusFilter === s
                ? 'border-gold/60 bg-gold/10 text-gold'
                : 'border-line bg-surface text-ink-soft hover:text-ink'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {listError && (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-400">
          {listError}
        </p>
      )}

      {/* Applications List */}
      {loadingList ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-3xl border border-line bg-surface p-6" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center">
          <p className="text-sm font-semibold text-ink">No applications found</p>
          <p className="mt-1 text-xs text-ink-soft">Try switching the status filter above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const applicantName = app.applicant?.full_name?.trim() || 'Applicant'
            const isConfirming = pendingConfirm?.id === app.id
            const isBusy = submittingId === app.id

            return (
              <div key={app.id} className="rounded-3xl border border-line bg-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <Avatar src={app.applicant?.avatar_url} alt={applicantName} size={46} />
                    <div>
                      <p className="text-sm font-semibold text-ink">{applicantName}</p>
                      <p className="text-xs text-ink-soft">{app.title}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        app.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : app.status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-gold/15 text-gold'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {app.expertise.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-[11px] text-ink-soft"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{app.bio}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-xs text-ink-faint">
                  <div className="flex flex-wrap gap-4">
                    <span>Experience: {app.years_experience} yrs</span>
                    <span>
                      License ({app.license_label}): {app.demo_license_no}
                    </span>
                    <span>Submitted: {new Date(app.created_at).toLocaleDateString()}</span>
                  </div>

                  {app.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2">
                      {isConfirming ? (
                        <>
                          <span className="text-xs font-semibold text-ink">
                            Confirm {pendingConfirm.decision}?
                          </span>
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => submitDecision(app.id, pendingConfirm.decision)}
                          >
                            {isBusy ? 'Saving…' : 'Confirm'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBusy}
                            onClick={() => setPendingConfirm(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setPendingConfirm({ id: app.id, decision: 'approved' })}
                          >
                            <Check size={14} /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => setPendingConfirm({ id: app.id, decision: 'rejected' })}
                          >
                            <X size={14} /> Reject
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Test Email Form */}
      <section className="max-w-xl rounded-3xl border border-line bg-surface p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
          <Mail size={18} className="text-gold" /> Send test email
        </h2>
        <p className="mt-1 text-xs text-ink-soft">
          Sends a plain-text test email only to your own verified admin email address.
        </p>
        <form onSubmit={handleTestEmail} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-soft">Subject (max 150)</label>
            <input
              required
              maxLength={150}
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="input-lux"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-soft">Message (max 2000)</label>
            <textarea
              rows={3}
              required
              maxLength={2000}
              value={emailText}
              onChange={(e) => setEmailText(e.target.value)}
              className="input-lux resize-none py-3"
            />
          </div>
          {emailResult && (
            <p className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-soft">
              {emailResult}
            </p>
          )}
          <Button type="submit" variant="outline" disabled={sendingEmail}>
            {sendingEmail ? 'Sending…' : 'Send test email'}
          </Button>
        </form>
      </section>
    </div>
  )
}
