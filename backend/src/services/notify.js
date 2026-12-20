import { env } from '../config/env.js'

const PROVIDER_TIMEOUT_MS = 10000

/**
 * Sends a plain-text email using Resend or Brevo configured via environment variables.
 * Never logs email addresses, phone numbers, or API keys.
 */
export async function sendEmail({ to, subject, text }) {
  if (!to || !env.EMAIL_PROVIDER || !env.EMAIL_FROM) {
    return { sent: false, reason: 'not_configured' }
  }

  if (env.EMAIL_PROVIDER === 'resend') {
    if (!env.RESEND_API_KEY) {
      return { sent: false, reason: 'not_configured' }
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    })

    if (!res.ok) {
      return { sent: false, reason: 'provider_error', status: res.status }
    }
    return { sent: true, provider: 'resend' }
  }

  if (env.EMAIL_PROVIDER === 'brevo') {
    if (!env.BREVO_API_KEY) {
      return { sent: false, reason: 'not_configured' }
    }

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { email: env.EMAIL_FROM },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    })

    if (!res.ok) {
      return { sent: false, reason: 'provider_error', status: res.status }
    }
    return { sent: true, provider: 'brevo' }
  }

  return { sent: false, reason: 'not_configured' }
}

/**
 * SMS notification stub. Does nothing unless profile.phone_verified is true,
 * profile.notify_sms is true, and an SMS provider is configured.
 * Never logs phone numbers or API keys.
 */
export async function sendSms({ profile, message }) {
  if (!profile?.phone_verified) {
    return { sent: false, reason: 'phone_not_verified' }
  }
  if (!profile?.notify_sms || !profile?.phone) {
    return { sent: false, reason: 'sms_disabled' }
  }
  if (!env.SMS_PROVIDER || !env.SMS_API_KEY || !message) {
    return { sent: false, reason: 'not_configured' }
  }

  // Groundwork stub — provider integration added in a later phase
  return { sent: false, reason: 'stub_disabled' }
}
