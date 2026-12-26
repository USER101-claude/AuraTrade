import { BadgeCheck, Plus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useToast } from '../components/Toast'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import {
  getMyAdvisorProfile,
  updateMyAdvisorProfile,
  updateMyAdvisorStatus,
  type AvailabilityStatus,
} from '../lib/advisors'

function dedupeTags(list: string[], maxLen: number): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of list) {
    const clean = raw.trim()
    if (!clean || clean.length > maxLen) continue
    if (!seen.has(clean)) {
      seen.add(clean)
      out.push(clean)
    }
  }
  return out
}

function TagEditor({
  label,
  hint,
  values,
  onChange,
  maxItems,
  maxLength,
  placeholder,
}: {
  label: string
  hint: string
  values: string[]
  onChange: (next: string[]) => void
  maxItems: number
  maxLength: number
  placeholder: string
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const clean = draft.trim()
    if (!clean) return
    if (clean.length > maxLength) return
    if (values.length >= maxItems) return
    if (!values.includes(clean)) {
      onChange([...values, clean])
    }
    setDraft('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add()
    }
  }

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-ink-soft">
        {label} <span className="font-normal text-ink-faint">({hint})</span>
      </label>
      <div className="flex gap-2">
        <input
          value={draft}
          maxLength={maxLength}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className="input-lux flex-1"
        />
        <Button type="button" variant="outline" onClick={add} disabled={values.length >= maxItems}>
          <Plus size={15} /> Add
        </Button>
      </div>
      {values.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {values.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-medium text-gold"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== tag))}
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
  )
}

export default function AdvisorProfile() {
  const { push } = useToast()

  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [saving, setSaving] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [expertise, setExpertise] = useState<string[]>([])
  const [yearsExperience, setYearsExperience] = useState('0')
  const [bio, setBio] = useState('')
  const [languages, setLanguages] = useState<string[]>([])
  const [education, setEducation] = useState('')
  const [certifications, setCertifications] = useState<string[]>([])
  const [markets, setMarkets] = useState<string[]>([])
  const [responseTimeMinutes, setResponseTimeMinutes] = useState('30')
  const [consultationPrice, setConsultationPrice] = useState('')
  const [status, setStatus] = useState<AvailabilityStatus>('online')

  useEffect(() => {
    let active = true
    setLoading(true)
    getMyAdvisorProfile()
      .then(({ advisor }) => {
        if (!active) return
        setTitle(advisor.title ?? '')
        setExpertise(advisor.expertise ?? [])
        setYearsExperience(String(advisor.years_experience ?? 0))
        setBio(advisor.bio ?? '')
        setLanguages(advisor.languages ?? [])
        setEducation(advisor.education ?? '')
        setCertifications(advisor.certifications ?? [])
        setMarkets(advisor.markets ?? [])
        setResponseTimeMinutes(String(advisor.response_time_minutes ?? 30))
        setConsultationPrice(advisor.consultation_price > 0 ? String(advisor.consultation_price) : '')
        setStatus(advisor.availability_status ?? 'online')
      })
      .catch(() => {
        if (!active) return
        setNotFound(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleStatusChange = async (next: AvailabilityStatus) => {
    setUpdatingStatus(true)
    setErrorMsg(null)
    try {
      await updateMyAdvisorStatus(next)
      setStatus(next)
      push('success', 'Status updated', `Availability set to ${next}.`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update availability status.'
      setErrorMsg(msg)
      push('error', 'Update failed', msg)
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    const cleanTitle = title.trim()
    const cleanBio = bio.trim()
    const cleanEducation = education.trim()
    const cleanExpertise = dedupeTags(expertise, 40)
    const cleanLanguages = dedupeTags(languages, 30)
    const cleanCerts = dedupeTags(certifications, 120)
    const cleanMarkets = dedupeTags(markets, 40)

    const yearsInt = Number.parseInt(yearsExperience, 10)
    const respInt = Number.parseInt(responseTimeMinutes, 10)
    const priceInt = Number.parseInt(consultationPrice, 10)

    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      setErrorMsg('Title must be between 2 and 120 characters.')
      return
    }
    if (cleanExpertise.length < 1 || cleanExpertise.length > 10) {
      setErrorMsg('Add between 1 and 10 expertise tags (each max 40 chars).')
      return
    }
    if (!Number.isInteger(yearsInt) || yearsInt < 0 || yearsInt > 70) {
      setErrorMsg('Years of experience must be a whole number between 0 and 70.')
      return
    }
    if (cleanBio.length < 20 || cleanBio.length > 1000) {
      setErrorMsg('Bio must be between 20 and 1000 characters.')
      return
    }
    if (cleanLanguages.length < 1 || cleanLanguages.length > 10) {
      setErrorMsg('Add between 1 and 10 languages (each max 30 chars).')
      return
    }
    if (cleanEducation.length > 300) {
      setErrorMsg('Education must be 300 characters or fewer.')
      return
    }
    if (cleanCerts.length > 10) {
      setErrorMsg('Add at most 10 certifications.')
      return
    }
    if (cleanMarkets.length > 10) {
      setErrorMsg('Add at most 10 markets.')
      return
    }
    if (!Number.isInteger(respInt) || respInt < 1 || respInt > 10080) {
      setErrorMsg('Response time must be between 1 and 10080 minutes.')
      return
    }
    if (!Number.isInteger(priceInt) || priceInt < 1 || priceInt > 100000) {
      setErrorMsg('Consultation price must be a whole number between 1 and 100000 INR.')
      return
    }

    setSaving(true)
    try {
      await updateMyAdvisorProfile({
        title: cleanTitle,
        expertise: cleanExpertise,
        years_experience: yearsInt,
        bio: cleanBio,
        languages: cleanLanguages,
        education: cleanEducation,
        certifications: cleanCerts,
        markets: cleanMarkets,
        response_time_minutes: respInt,
        consultation_price: priceInt,
      })
      setExpertise(cleanExpertise)
      setLanguages(cleanLanguages)
      setCertifications(cleanCerts)
      setMarkets(cleanMarkets)
      setSuccessMsg('Your advisor profile has been saved.')
      push('success', 'Profile saved', 'Your directory profile is now updated.')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save advisor profile.'
      setErrorMsg(msg)
      push('error', 'Save failed', msg)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="h-12 w-64 animate-pulse rounded-2xl bg-surface" />
        <div className="h-96 animate-pulse rounded-3xl border border-line bg-surface" />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="max-w-2xl rounded-3xl border border-line bg-surface p-8 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Advisor profile not found</h1>
        <p className="mt-2 text-sm text-ink-soft">
          We could not load your advisor profile right now. Please try again later.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <Reveal>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold">
            <BadgeCheck size={13} /> Directory Profile
          </span>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="mt-3 font-display text-4xl font-semibold text-ink">Advisor Profile</h1>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-1.5 text-sm text-ink-soft">
            Complete your profile and set a consultation price (INR) to appear in the public directory.
          </p>
        </Reveal>
      </div>

      {/* Availability Status */}
      <section className="rounded-3xl border border-line bg-surface p-6">
        <h2 className="font-display text-xl font-semibold text-ink">Availability Status</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(['online', 'busy', 'away'] as AvailabilityStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              disabled={updatingStatus}
              onClick={() => void handleStatusChange(s)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold capitalize transition-colors disabled:opacity-50 ${
                status === s
                  ? 'border-gold/60 bg-gold/10 text-gold'
                  : 'border-line bg-surface-2 text-ink-soft hover:text-ink'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-5 rounded-3xl border border-line bg-surface p-6 md:p-8">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Professional title (2–120)</label>
          <input
            required
            minLength={2}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-lux"
          />
        </div>

        <TagEditor
          label="Expertise"
          hint="1–10 tags, max 40 chars"
          values={expertise}
          onChange={setExpertise}
          maxItems={10}
          maxLength={40}
          placeholder="e.g. options, risk, value"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Years experience (0–70)</label>
            <input
              type="number"
              required
              min={0}
              max={70}
              step={1}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="input-lux"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Response time (min)</label>
            <input
              type="number"
              required
              min={1}
              max={10080}
              step={1}
              value={responseTimeMinutes}
              onChange={(e) => setResponseTimeMinutes(e.target.value)}
              className="input-lux"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Price (INR, 1–100000)</label>
            <input
              type="number"
              required
              min={1}
              max={100000}
              step={1}
              value={consultationPrice}
              onChange={(e) => setConsultationPrice(e.target.value)}
              placeholder="1500"
              className="input-lux"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Bio (20–1000 characters)</label>
          <textarea
            rows={4}
            required
            minLength={20}
            maxLength={1000}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="input-lux resize-none py-3"
          />
        </div>

        <TagEditor
          label="Languages"
          hint="1–10 languages, max 30 chars"
          values={languages}
          onChange={setLanguages}
          maxItems={10}
          maxLength={30}
          placeholder="e.g. English, Hindi"
        />

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink-soft">Education (max 300 chars)</label>
          <input
            maxLength={300}
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            placeholder="MBA Finance, IIM Indore"
            className="input-lux"
          />
        </div>

        <TagEditor
          label="Certifications"
          hint="0–10 items, max 120 chars"
          values={certifications}
          onChange={setCertifications}
          maxItems={10}
          maxLength={120}
          placeholder="e.g. CFA Charterholder"
        />

        <TagEditor
          label="Markets"
          hint="0–10 markets, max 40 chars"
          values={markets}
          onChange={setMarkets}
          maxItems={10}
          maxLength={40}
          placeholder="e.g. NIFTY 50, Equities"
        />

        {errorMsg && (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-400">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-400">
            {successMsg}
          </p>
        )}

        <Button type="submit" size="lg" disabled={saving}>
          {saving ? 'Saving…' : 'Save advisor profile'}
        </Button>
      </form>
    </div>
  )
}
