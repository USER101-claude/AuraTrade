import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { sendEmail } from '../services/notify.js'

const router = Router()

const testEmailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many test email requests. Please try again later.' },
})

const listQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})

const applicationIdParamsSchema = z.object({
  id: z.string().uuid(),
})

const reviewBodySchema = z
  .object({
    decision: z.enum(['approved', 'rejected']),
  })
  .strict()

const testEmailBodySchema = z
  .object({
    subject: z.string().trim().min(1).max(150).default('AuraTrade Admin Test Email'),
    text: z.string().trim().min(1).max(2000).default('This is a plain-text test email from AuraTrade.'),
  })
  .strict()

function mapReviewRpcError(message = '') {
  const msg = message.trim()
  if (msg === 'application_not_found') {
    return { status: 404, error: 'Application not found' }
  }
  if (msg === 'already_reviewed' || msg === 'applicant_not_client') {
    return { status: 409, error: 'Application cannot be reviewed in its current state' }
  }
  if (msg === 'not_admin') {
    return { status: 403, error: 'Insufficient permissions' }
  }
  if (msg === 'invalid_decision') {
    return { status: 400, error: 'Invalid decision' }
  }
  return { status: 500, error: 'Internal server error' }
}

router.get(
  '/applications',
  requireAuth,
  requireRole('admin'),
  validate({ query: listQuerySchema }),
  async (req, res) => {
    try {
      const { status, limit, offset } = req.validated.query

      let query = supabaseAdmin
        .from('advisor_applications')
        .select(
          'id, user_id, title, expertise, years_experience, bio, demo_license_no, license_label, status, reviewed_by, reviewed_at, created_at, applicant:profiles!advisor_applications_user_id_fkey(full_name, avatar_url)',
        )
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (status) {
        query = query.eq('status', status)
      }

      const { data, error } = await query
      if (error) {
        return res.status(500).json({ error: 'Internal server error' })
      }

      return res.status(200).json({ applications: data ?? [] })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

router.patch(
  '/applications/:id',
  requireAuth,
  requireRole('admin'),
  validate({ params: applicationIdParamsSchema, body: reviewBodySchema }),
  async (req, res) => {
    try {
      const { id } = req.validated.params
      const { decision } = req.validated.body

      const { data, error } = await supabaseAdmin.rpc('review_advisor_application', {
        p_application_id: id,
        p_decision: decision,
        p_admin_id: req.user.id,
      })

      if (error) {
        if (error.code === '23514') {
          return res.status(400).json({ error: 'Invalid input data' })
        }
        const mapped = mapReviewRpcError(error.message)
        return res.status(mapped.status).json({ error: mapped.error })
      }

      return res.status(200).json({ application: data })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

router.post(
  '/notify/test-email',
  testEmailLimiter,
  requireAuth,
  requireRole('admin'),
  validate({ body: testEmailBodySchema }),
  async (req, res) => {
    try {
      const adminEmail = req.user.email
      if (!adminEmail) {
        return res.status(400).json({ error: 'Admin account has no verified email address' })
      }

      const { subject, text } = req.validated.body
      const result = await sendEmail({
        to: adminEmail,
        subject,
        text,
      })

      return res.status(200).json(result)
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  },
)

export default router
