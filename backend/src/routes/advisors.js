import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'

const router = Router()

const COOLDOWN_MS = 24 * 60 * 60 * 1000

const CATEGORY_KEYWORD_MAP = {
  options: 'option',
  value: 'value',
  technical: 'technical',
  macro: 'macro',
  risk: 'risk',
  psych: 'psych',
  ipo: 'ipo',
}

const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many application attempts. Please try again later.' },
})

const directoryLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many directory requests. Please try again later.' },
})

const applyBodySchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    expertise: z.array(z.string().trim().min(1).max(40)).min(1).max(10),
    years_experience: z.number().int().min(0).max(70),
    bio: z.string().trim().min(20).max(1000),
    demo_license_no: z.string().trim().min(3).max(80),
  })
  .strict()

const updateAdvisorProfileSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    expertise: z.array(z.string().trim().min(1).max(40)).min(1).max(10),
    years_experience: z.number().int().min(0).max(70),
    bio: z.string().trim().min(20).max(1000),
    languages: z.array(z.string().trim().min(1).max(30)).min(1).max(10),
    education: z.string().trim().max(300),
    certifications: z.array(z.string().trim().min(1).max(120)).max(10),
    markets: z.array(z.string().trim().min(1).max(40)).max(10),
    response_time_minutes: z.number().int().min(1).max(10080),
    consultation_price: z.number().int().min(1).max(100000),
  })
  .strict()

const updateStatusSchema = z
  .object({
    availability_status: z.enum(['online', 'busy', 'away']),
  })
  .strict()

const directoryQuerySchema = z
  .object({
    search: z.string().trim().max(80).optional(),
    category: z.enum(['options', 'value', 'technical', 'macro', 'risk', 'psych', 'ipo']).optional(),
    price: z.enum(['any', 'low', 'mid', 'high']).default('any'),
    onlineOnly: z.enum(['true', 'false']).optional(),
    sort: z.enum(['rating', 'price', 'consultations']).default('rating'),
    page: z.coerce.number().int().min(1).max(200).default(1),
    limit: z.coerce.number().int().min(1).max(24).default(12),
  })
  .strict()

const advisorIdParamsSchema = z.object({
  id: z.string().uuid(),
})

const APPLICATION_COLUMNS =
  'id, user_id, title, expertise, years_experience, bio, demo_license_no, license_label, status, reviewed_by, reviewed_at, created_at'

const ADVISOR_SELF_COLUMNS =
  'id, user_id, title, expertise, years_experience, bio, demo_license_no, license_label, verified, availability_status, languages, education, certifications, markets, response_time_minutes, consultation_price, rating_avg, review_count, consultation_count, is_demo, created_at, updated_at'

const ADVISOR_PUBLIC_SELECT =
  'id, title, expertise, years_experience, bio, demo_license_no, license_label, verified, availability_status, languages, education, certifications, markets, response_time_minutes, consultation_price, rating_avg, review_count, consultation_count, is_demo, updated_at, profile:profiles!advisors_user_id_fkey(full_name, avatar_url)'

function pickPublicAdvisor(row) {
  return {
    id: row.id,
    full_name: row.full_name ?? row.profile?.full_name ?? null,
    avatar_url: row.avatar_url ?? row.profile?.avatar_url ?? null,
    title: row.title,
    expertise: row.expertise ?? [],
    years_experience: row.years_experience,
    bio: row.bio,
    demo_license_no: row.demo_license_no,
    license_label: row.license_label,
    verified: row.verified,
    availability_status: row.availability_status,
    languages: row.languages ?? [],
    education: row.education ?? '',
    certifications: row.certifications ?? [],
    markets: row.markets ?? [],
    response_time_minutes: row.response_time_minutes,
    consultation_price: row.consultation_price,
    rating_avg: row.rating_avg,
    review_count: row.review_count,
    consultation_count: row.consultation_count,
    is_demo: row.is_demo,
    updated_at: row.updated_at,
  }
}

// ============================================================
// Literal routes MUST be registered before /:id
// ============================================================

router.post(
  '/apply',
  applyLimiter,
  requireAuth,
  requireRole('client'),
  validate({ body: applyBodySchema }),
  async (req, res) => {
    try {
      const { title, expertise, years_experience, bio, demo_license_no } = req.validated.body

      const { data: latest, error: latestError } = await supabaseAdmin
        .from('advisor_applications')
        .select('id, status, reviewed_at, created_at')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (latestError) {
        return res.status(500).json({ error: 'Internal server error' })
      }

      if (latest?.status === 'rejected') {
        const rejectedAt = new Date(latest.reviewed_at ?? latest.created_at).getTime()
        if (Number.isFinite(rejectedAt) && Date.now() - rejectedAt < COOLDOWN_MS) {
          return res.status(429).json({
            error: 'Please wait 24 hours after a rejected application before reapplying.',
          })
        }
      }

      const { data: created, error: insertError } = await supabaseAdmin
        .from('advisor_applications')
        .insert({
          user_id: req.user.id,
          title,
          expertise,
          years_experience,
          bio,
          demo_license_no,
          license_label: 'Demo Data',
          status: 'pending',
        })
        .select(APPLICATION_COLUMNS)
        .single()

      if (insertError) {
        if (insertError.code === '23505') {
          return res.status(409).json({ error: 'You already have a pending application' })
        }
        if (insertError.code === '23514') {
          return res.status(400).json({ error: 'Invalid application data' })
        }
        return res.status(500).json({ error: 'Internal server error' })
      }

      await supabaseAdmin.from('audit_logs').insert({
        actor_id: req.user.id,
        action: 'advisor_application.submitted',
        target_type: 'advisor_application',
        target_id: created.id,
        metadata: { years_experience },
      })

      return res.status(201).json({ application: created })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

router.get('/application/me', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('advisor_applications')
      .select(APPLICATION_COLUMNS)
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      return res.status(500).json({ error: 'Internal server error' })
    }

    return res.status(200).json({ application: data ?? null })
  } catch {
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/me', requireAuth, requireRole('advisor'), async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('advisors')
      .select(ADVISOR_SELF_COLUMNS)
      .eq('user_id', req.user.id)
      .maybeSingle()

    if (error) {
      return res.status(500).json({ error: 'Internal server error' })
    }
    if (!data) {
      return res.status(404).json({ error: 'Advisor profile not found' })
    }

    return res.status(200).json({ advisor: data })
  } catch {
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.put(
  '/me',
  requireAuth,
  requireRole('advisor'),
  validate({ body: updateAdvisorProfileSchema }),
  async (req, res) => {
    try {
      const {
        title,
        expertise,
        years_experience,
        bio,
        languages,
        education,
        certifications,
        markets,
        response_time_minutes,
        consultation_price,
      } = req.validated.body

      const { data: updated, error } = await supabaseAdmin
        .from('advisors')
        .update({
          title,
          expertise,
          years_experience,
          bio,
          languages,
          education,
          certifications,
          markets,
          response_time_minutes,
          consultation_price,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', req.user.id)
        .select(ADVISOR_SELF_COLUMNS)
        .maybeSingle()

      if (error) {
        if (error.code === '23514') {
          return res.status(400).json({ error: 'Invalid advisor profile data' })
        }
        return res.status(500).json({ error: 'Internal server error' })
      }
      if (!updated) {
        return res.status(404).json({ error: 'Advisor profile not found' })
      }

      await supabaseAdmin.from('audit_logs').insert({
        actor_id: req.user.id,
        action: 'advisor.profile_updated',
        target_type: 'advisor',
        target_id: updated.id,
        metadata: {
          consultation_price,
          response_time_minutes,
          years_experience,
        },
      })

      return res.status(200).json({ advisor: updated })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

router.patch(
  '/me/status',
  requireAuth,
  requireRole('advisor'),
  validate({ body: updateStatusSchema }),
  async (req, res) => {
    try {
      const { availability_status } = req.validated.body

      const { data: updated, error } = await supabaseAdmin
        .from('advisors')
        .update({
          availability_status,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', req.user.id)
        .select('id, availability_status, updated_at')
        .maybeSingle()

      if (error) {
        if (error.code === '23514') {
          return res.status(400).json({ error: 'Invalid availability status' })
        }
        return res.status(500).json({ error: 'Internal server error' })
      }
      if (!updated) {
        return res.status(404).json({ error: 'Advisor profile not found' })
      }

      return res.status(200).json({ advisor: updated })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

// ============================================================
// Public Advisor Directory Routes
// ============================================================

router.get(
  '/',
  directoryLimiter,
  validate({ query: directoryQuerySchema }),
  async (req, res) => {
    try {
      const { search, category, price, onlineOnly, sort, page, limit } = req.validated.query
      const offset = (page - 1) * limit

      const { data, error } = await supabaseAdmin.rpc('search_advisors', {
        p_search: search && search.length > 0 ? search : null,
        p_category: category ? CATEGORY_KEYWORD_MAP[category] : null,
        p_price_bucket: price === 'any' ? null : price,
        p_online_only: onlineOnly === 'true',
        p_sort: sort,
        p_limit: limit,
        p_offset: offset,
      })

      if (error) {
        return res.status(500).json({ error: 'Internal server error' })
      }

      const rows = Array.isArray(data) ? data : []
      const total = rows.length > 0 ? Number(rows[0].total_count ?? 0) : 0
      const items = rows.map(pickPublicAdvisor)

      return res.status(200).json({
        items,
        total,
        page,
        limit,
      })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

router.get(
  '/:id',
  directoryLimiter,
  validate({ params: advisorIdParamsSchema }),
  async (req, res) => {
    try {
      const { id } = req.validated.params

      const { data, error } = await supabaseAdmin
        .from('advisors')
        .select(ADVISOR_PUBLIC_SELECT)
        .eq('id', id)
        .eq('verified', true)
        .gt('consultation_price', 0)
        .maybeSingle()

      if (error) {
        return res.status(500).json({ error: 'Internal server error' })
      }
      if (!data) {
        return res.status(404).json({ error: 'Advisor not found' })
      }

      return res.status(200).json(pickPublicAdvisor(data))
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

export default router
