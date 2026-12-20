import 'dotenv/config'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const DEMO_EMAIL_REGEX = /^demo-advisor-\d+@demo\.invalid$/

const DEMO_ADVISORS = [
  {
    email: 'demo-advisor-1@demo.invalid',
    full_name: 'Vikram Deshmukh',
    title: 'Options & Derivatives Strategist',
    demo_license_no: 'DEMO-0001',
    expertise: ['options', 'risk', 'volatility', 'hedging'],
    years_experience: 14,
    availability_status: 'online',
    languages: ['English', 'Hindi', 'Marathi'],
    education: 'MBA Finance, IIM Indore (Demo)',
    certifications: ['CFA Charterholder (Demo)', 'NISM VIII Derivatives (Demo)'],
    markets: ['NIFTY 50', 'BANKNIFTY', 'Index Options'],
    response_time_minutes: 15,
    consultation_price: 1800,
    rating_avg: 4.9,
    review_count: 84,
    consultation_count: 310,
    bio: 'Focuses on defined-risk option structures, iron condors, and weekly expiry risk management for disciplined retail traders. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-2@demo.invalid',
    full_name: 'Ananya Nair',
    title: 'Fundamental & Value Equity Analyst',
    demo_license_no: 'DEMO-0002',
    expertise: ['value', 'fundamental', 'equities', 'long-term'],
    years_experience: 11,
    availability_status: 'online',
    languages: ['English', 'Malayalam', 'Hindi'],
    education: 'CA, ICAI & M.Com (Demo)',
    certifications: ['NISM XV Research Analyst (Demo)'],
    markets: ['Indian Equities', 'Mid-Cap Value', 'Blue Chips'],
    response_time_minutes: 30,
    consultation_price: 1200,
    rating_avg: 4.8,
    review_count: 62,
    consultation_count: 245,
    bio: 'Helps long-term investors evaluate balance sheets, free cash flow, and margin of safety across sectors. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-3@demo.invalid',
    full_name: 'Rohan Kulkarni',
    title: 'Technical Analysis & Price Action Coach',
    demo_license_no: 'DEMO-0003',
    expertise: ['technical', 'swing trading', 'price action', 'charts'],
    years_experience: 8,
    availability_status: 'online',
    languages: ['English', 'Hindi', 'Kannada'],
    education: 'B.Tech Computer Science (Demo)',
    certifications: ['CMT Level II Candidate (Demo)'],
    markets: ['NSE Large Cap', 'Swing Setups', 'Index Futures'],
    response_time_minutes: 20,
    consultation_price: 650,
    rating_avg: 4.7,
    review_count: 49,
    consultation_count: 190,
    bio: 'Specializes in multi-timeframe support/resistance mapping, breakout validation, and clean entry/exit checklists. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-4@demo.invalid',
    full_name: 'Meera Krishnan',
    title: 'Global Macro & Asset Allocation Advisor',
    demo_license_no: 'DEMO-0004',
    expertise: ['macro', 'rates', 'commodities', 'allocation'],
    years_experience: 16,
    availability_status: 'busy',
    languages: ['English', 'Tamil'],
    education: 'M.Sc Economics, LSE (Demo)',
    certifications: ['CFA Charterholder (Demo)', 'FRM (Demo)'],
    markets: ['Global Equities', 'Gold & Commodities', 'Fixed Income'],
    response_time_minutes: 60,
    consultation_price: 2800,
    rating_avg: 4.9,
    review_count: 91,
    consultation_count: 420,
    bio: 'Guides HNI portfolios through interest-rate cycles, currency shifts, and cross-asset diversification strategies. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-5@demo.invalid',
    full_name: 'Kabir Malhotra',
    title: 'Risk Management & Drawdown Specialist',
    demo_license_no: 'DEMO-0005',
    expertise: ['risk', 'portfolio', 'position sizing', 'volatility'],
    years_experience: 10,
    availability_status: 'online',
    languages: ['English', 'Hindi', 'Punjabi'],
    education: 'MBA Quantitative Finance (Demo)',
    certifications: ['FRM Certified (Demo)'],
    markets: ['Multi-Asset', 'Equities', 'Derivatives'],
    response_time_minutes: 25,
    consultation_price: 950,
    rating_avg: 4.8,
    review_count: 57,
    consultation_count: 205,
    bio: 'Builds position-sizing rules, stop-loss frameworks, and drawdown limits tailored to individual capital and risk tolerance. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-6@demo.invalid',
    full_name: 'Priya Chatterjee',
    title: 'Trading Psychology & Discipline Mentor',
    demo_license_no: 'DEMO-0006',
    expertise: ['psychology', 'discipline', 'behavioral finance', 'journaling'],
    years_experience: 9,
    availability_status: 'away',
    languages: ['English', 'Bengali', 'Hindi'],
    education: 'M.A. Applied Psychology (Demo)',
    certifications: ['Behavioral Finance Specialist (Demo)'],
    markets: ['Retail Equities', 'Active Trading', 'Long-Term Investing'],
    response_time_minutes: 45,
    consultation_price: 450,
    rating_avg: 4.6,
    review_count: 38,
    consultation_count: 140,
    bio: 'Works with active traders to eliminate overtrading, revenge trades, and emotional decision-making using structured review habits. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-7@demo.invalid',
    full_name: 'Arjun Mehta',
    title: 'IPO & FinTech Growth Advisor',
    demo_license_no: 'DEMO-0007',
    expertise: ['ipo', 'fintech', 'growth stocks', 'valuation'],
    years_experience: 12,
    availability_status: 'online',
    languages: ['English', 'Gujarati', 'Hindi'],
    education: 'MBA Strategy & Finance (Demo)',
    certifications: ['NISM X-A Investment Adviser (Demo)'],
    markets: ['Primary Markets', 'FinTech', 'Mid-Cap Growth'],
    response_time_minutes: 40,
    consultation_price: 2400,
    rating_avg: 4.7,
    review_count: 44,
    consultation_count: 165,
    bio: 'Analyzes DRHP filings, unit economics, and listing valuations for investors evaluating upcoming IPOs and emerging fintech companies. (Demo profile - fictional data)',
  },
  {
    email: 'demo-advisor-8@demo.invalid',
    full_name: 'Siddharth Rao',
    title: 'Starter Portfolio & Index Strategist',
    demo_license_no: 'DEMO-0008',
    expertise: ['value', 'risk', 'index funds', 'allocation'],
    years_experience: 6,
    availability_status: 'online',
    languages: ['English', 'Telugu', 'Hindi'],
    education: 'B.Com (Hons), Finance (Demo)',
    certifications: ['NISM V-A Mutual Fund (Demo)'],
    markets: ['Index ETFs', 'NIFTY 50', 'Blue Chips'],
    response_time_minutes: 10,
    consultation_price: 350,
    rating_avg: 4.5,
    review_count: 33,
    consultation_count: 128,
    bio: 'Helps first-time investors design low-cost SIP allocations, emergency buffers, and disciplined rebalancing schedules. (Demo profile - fictional data)',
  },
]

function printUsage() {
  console.log('Usage:')
  console.log('  node scripts/seed-demo-advisors.js --confirm           Seed 8 fictional demo advisors (idempotent)')
  console.log('  node scripts/seed-demo-advisors.js --remove --confirm  Remove seeded demo advisors')
}

async function listAllAuthUsers(supabaseAdmin) {
  const users = []
  let page = 1
  const perPage = 200
  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage })
    if (error) throw new Error('Failed to list auth users')
    const batch = data?.users ?? []
    users.push(...batch)
    if (batch.length < perPage) break
    page += 1
  }
  return users
}

async function main() {
  const args = new Set(process.argv.slice(2))
  const confirmed = args.has('--confirm')
  const shouldRemove = args.has('--remove')

  if (!confirmed) {
    printUsage()
    process.exit(1)
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.')
    process.exit(1)
  }

  let hostname = 'unknown'
  try {
    hostname = new URL(supabaseUrl).hostname
  } catch {
    console.error('Invalid SUPABASE_URL.')
    process.exit(1)
  }

  console.log(`Target Supabase host: ${hostname}`)

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  if (shouldRemove) {
    console.log('Removing demo advisors (matching demo-advisor-<n>@demo.invalid AND is_demo = true)...')
    const { data: demoAdvisorRows, error: advisorQueryError } = await supabaseAdmin
      .from('advisors')
      .select('id, user_id, demo_license_no, is_demo')
      .eq('is_demo', true)

    if (advisorQueryError) {
      throw new Error('Failed to query demo advisors')
    }

    const demoUserIds = new Set((demoAdvisorRows ?? []).map((row) => row.user_id))
    const allUsers = await listAllAuthUsers(supabaseAdmin)

    let removedCount = 0
    for (const user of allUsers) {
      const email = (user.email ?? '').toLowerCase()
      if (DEMO_EMAIL_REGEX.test(email) && demoUserIds.has(user.id)) {
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id)
        if (deleteError) {
          console.error(`Failed to remove demo user id=${user.id}`)
        } else {
          removedCount += 1
        }
      }
    }

    console.log(`Removed ${removedCount} demo advisor account(s).`)
    return
  }

  console.log('Seeding 8 fictional demo advisors...')
  const existingUsers = await listAllAuthUsers(supabaseAdmin)
  const usersByEmail = new Map(
    existingUsers
      .filter((u) => typeof u.email === 'string')
      .map((u) => [u.email.toLowerCase(), u]),
  )

  let createdUsers = 0
  let reusedUsers = 0
  let upsertedAdvisors = 0

  for (const item of DEMO_ADVISORS) {
    const emailKey = item.email.toLowerCase()
    let userId = usersByEmail.get(emailKey)?.id

    if (!userId) {
      const randomPassword = crypto.randomBytes(32).toString('base64url')
      const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email: item.email,
        password: randomPassword,
        email_confirm: true,
        user_metadata: {
          full_name: item.full_name,
        },
      })
      if (createError || !created?.user?.id) {
        throw new Error(`Failed to create auth user for ${item.demo_license_no}`)
      }
      userId = created.user.id
      createdUsers += 1
    } else {
      reusedUsers += 1
    }

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({
        full_name: item.full_name,
        role: 'advisor',
      })
      .eq('id', userId)

    if (profileError) {
      throw new Error(`Failed to update profile for ${item.demo_license_no}`)
    }

    const { error: advisorError } = await supabaseAdmin
      .from('advisors')
      .upsert(
        {
          user_id: userId,
          title: item.title,
          expertise: item.expertise,
          years_experience: item.years_experience,
          bio: item.bio,
          demo_license_no: item.demo_license_no,
          license_label: 'Demo Data',
          verified: true,
          availability_status: item.availability_status,
          languages: item.languages,
          education: item.education,
          certifications: item.certifications,
          markets: item.markets,
          response_time_minutes: item.response_time_minutes,
          consultation_price: item.consultation_price,
          rating_avg: item.rating_avg,
          review_count: item.review_count,
          consultation_count: item.consultation_count,
          is_demo: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      )

    if (advisorError) {
      throw new Error(`Failed to upsert advisor row for ${item.demo_license_no}`)
    }

    upsertedAdvisors += 1
  }

  console.log(
    `Done. createdUsers=${createdUsers}, reusedUsers=${reusedUsers}, upsertedAdvisors=${upsertedAdvisors}.`,
  )
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Seed script failed')
  process.exit(1)
})
