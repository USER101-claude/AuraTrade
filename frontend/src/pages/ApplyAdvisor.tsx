import { AlertCircle, BadgeCheck, CheckCircle2, Clock, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { apiFetch } from '../lib/api'
import { useAuth } from '../lib/auth'

type AdvisorApplication = {
  id: string
  user_id: string
  title: string
  expertise: string[]
  years_experience: number
  bio: string
  demo_license_no: string
  license_label: string
  status: 'pending' | 'approved' | 'rejected'
  reviewed_at: string | null
  created_at: string
}

export default function ApplyAdvisor() {
  const { profile, refreshProfile } = useAuth()
  const { push } = useToast()

  const [application, setApplication] = useState<AdvisorApplication | null>(null)
  const [loadingApp, setLoadingApp] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [tagDraft, setTagDraft] = useState('')
  const [expertise, setExpertise] = useState<string[]>([])
  const [yearsExperience, setYearsExperience] = useState('')
  const [bio, setBio] = useState('')
  const [demoLicenseNo, setDemoLicenseNo] = useState('')

  const loadStatus = useCallback(async () => {
    setLoadingApp(true)
    try {
      await refreshProfile()
      const res = await apiFetch<{ application: AdvisorApplication | null }>('/api/v1/advisors/application/me')
      setApplication(res.application ?? null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load application status.'
      setErrorMsg(msg)
    } finally {
      setLoadingApp(false)
    }
  }, [refreshProfile])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  if (profile?.role === 'advisor') {
    return <Navigate to="/advisor" replace />
  }

  const addTag = () => {
    const clean = tagDraft.trim()
    if (!clean) return
    if (clean.length > 40) {
      setErrorMsg('Each expertise tag must be 40 characters or fewer.')
      return
    }
    if (expertise.length >= 10) {
      setErrorMsg('You can add up to 10 expertise tags.')
      return
    }
    if (!expertise.includes(clean)) {
      setExpertise((prev) => [...prev, clean])
    }
    setTagDraft('')
    setErrorMsg(null)
  }

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag()
    }
  }

  const removeTag = (tag: string) => {
    setExpertise((prev) => prev.filter((t) => t !== tag))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const cleanTitle = title.trim()
    const cleanBio = bio.trim()
    const cleanLicense = demoLicenseNo.trim()
    const parsedYears = Number(yearsExperience)

    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      setErrorMsg('Professional title must be between 2 and 120 characters.')
      return
    }
    if (expertise.length < 1 || expertise.length > 10) {
      setErrorMsg('Please add between 1 and 10 expertise tags.')
      return
    }
    if (!Number.isInteger(parsedYears) || parsedYears < 0 || parsedYears > 70) {
      setErrorMsg('Years of experience must be a whole number between 0 and 70.')
      return
    }
    if (cleanBio.length < 20 || cleanBio.length > 1000) {
      setErrorMsg('Short bio must be between 20 and 1000 characters.')
      return
    }
    if (cleanLicense.length < 3 || cleanLicense.length > 80) {
      setErrorMsg('Demo license number must be between 3 and 80 characters.')
      return
    }

    setSubmitting(true)
    try {
      const res = await apiFetch<{ application: AdvisorApplication }>('/api/v1/advisors/apply', {
        method: 'POST',
        body: JSON.stringify({
          title: cleanTitle,
          expertise,
          years_experience: parsedYears,
          bio: cleanBio,
          demo_license_no: cleanLicense,
        }),
      })
      setApplication(res.application)
      push('success', 'Application submitted', 'Your advisor application is now pending review.')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not submit application.'
      setErrorMsg(msg)
      push('error', 'Submission failed', msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-gold">
            <BadgeCheck size={13} /> Advisor Onboarding
          </span>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="mt-4 font-display text-4xl font-semibold text-ink">Apply as an Advisor</h1>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-2 text-sm text-ink-soft">
            Share your credentials for admin review. Approved advisors unlock the dedicated Advisor Portal.
          </p>
        </Reveal>
      </div>

      {loadingApp ? (
        <div className="rounded-3xl border border-line bg-surface p-6">
          <div className="h-5 w-48 animate-pulse rounded bg-surface-2" />
          <div className="mt-3 h-4 w-72 animate-pulse rounded bg-surface-2" />
        </div>
      ) : (
        application && (
          <Reveal>
            <div
              className={`rounded-3xl border p-6 ${
                application.status === 'pending'
                  ? 'border-gold/40 bg-gold/8'
                  : application.status === 'approved'
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex items-start gap-3">
                {application.status === 'pending' && <Clock size={20} className="mt-0.5 shrink-0 text-gold" />}
                {application.status === 'approved' && <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-400" />}
                {application.status === 'rejected' && <AlertCircle size={20} className="mt-0.5 shrink-0 text-rose-400" />}
                <div>
                  <p className="text-sm font-semibold capitalize text-ink">
                    Application status: {application.status}
                  </p>
                  <p className="mt-1 text-xs text-ink-soft">
                    {application.status === 'pending' &&
                      'Your application is currently under review by an administrator.'}
                    {application.status === 'approved' &&
                      'Your application was approved! Refreshing your role will route you to the Advisor Portal.'}
                    {application.status === 'rejected' &&
                      'Your previous application was not approved. You may reapply after the 24-hour cooldown.'}
                  </p>
                  <p className="mt-2 text-xs text-ink-faint">
                    Title: {application.title} · License ({application.license_label}): {application.demo_license_no}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        )
      )}

      {!loadingApp && application?.status !== 'pending' && (
        <Reveal delay={0.08}>
          <form onSubmit={submit} className="space-y-5 rounded-3xl border border-line bg-surface p-6 md:p-8">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Professional title</label>
              <input
                required
                minLength={2}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Chartered Wealth Strategist"
                className="input-lux"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
                Expertise tags <span className="font-normal text-ink-faint">(1–10 tags, press Enter to add)</span>
              </label>
              <div className="flex gap-2">
                <input
                  value={tagDraft}
                  maxLength={40}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="e.g. Options, Risk Management, Equities"
                  className="input-lux flex-1"
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  <Plus size={15} /> Add
                </Button>
              </div>
              {expertise.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {expertise.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-medium text-gold"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="hover:text-ink"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Years of experience (0–70)</label>
              <input
                type="number"
                required
                min={0}
                max={70}
                step={1}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                placeholder="8"
                className="input-lux"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Short bio (20–1000 characters)</label>
              <textarea
                rows={4}
                required
                minLength={20}
                maxLength={1000}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your market background, investment philosophy, and client focus..."
                className="input-lux resize-none py-3"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Demo license number</label>
              <input
                required
                minLength={3}
                maxLength={80}
                value={demoLicenseNo}
                onChange={(e) => setDemoLicenseNo(e.target.value)}
                placeholder="DEMO-ADV-001"
                className="input-lux"
              />
              <p className="mt-1.5 text-[11px] text-ink-faint">
                Demo Data: this is a fictional number for this project, not a real license.
              </p>
            </div>

            {errorMsg && (
              <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-400">
                {errorMsg}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? 'Submitting application…' : 'Submit application'}
            </Button>
          </form>
        </Reveal>
      )}
    </div>
  )
}
