# AuraTrade — Phase 1 (Authentication & Profiles)

Private wealth guidance platform built with React + TypeScript + Vite (`frontend/`), Node.js + Express (`backend/`), and Supabase Auth + Postgres (`supabase/migrations/`).

---

## 1. Supabase Setup

1. Create a Supabase project and open **SQL Editor**.
2. Run [`supabase/migrations/0001_profiles.sql`](supabase/migrations/0001_profiles.sql).
3. In **Authentication → Providers → Email**:
   - Enable **Email** provider.
   - Enable **Confirm email** (so unverified users cannot sign in before OTP verification).
   - Ensure the **Confirm signup** email template includes `{{ .Token }}` so users receive the 6-digit OTP code.

---

## 2. Environment Variables

Copy each `.env.example` to `.env` and fill in your Supabase keys:

- `frontend/.env` (from [`frontend/.env.example`](frontend/.env.example)):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_API_URL=http://localhost:4000`
- `backend/.env` (from [`backend/.env.example`](backend/.env.example)):
  - `PORT=4000`
  - `NODE_ENV=development`
  - `FRONTEND_URL=http://localhost:5173`
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`

---

## 3. Exact Run Commands

### Backend (`backend/`)
```powershell
cd backend
npm install
npm run dev
```
Health check: `http://localhost:4000/health` → `{"status":"ok"}`

### Frontend (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
```
App URL: `http://localhost:5173`

---

## 4. Manual Test Checklist

1. **Signup + OTP sent**:
   - Go to `/signup`, enter name, email, password, and submit.
   - Confirm the 6-digit OTP verification screen appears and an email with the 6-digit code is received.
2. **Login before OTP verification must fail**:
   - Before entering the OTP, go to `/login` and try signing in with the newly created email/password.
   - Confirm login fails (e.g., `Email not confirmed`) and does not redirect to `/app`.
3. **Wrong OTP**:
   - On the `/signup` OTP step, enter an invalid 6-digit code (e.g., `000000`) and submit.
   - Confirm an error message is shown and you remain on the OTP step (not redirected to `/app`).
4. **Valid OTP verification**:
   - Enter the valid 6-digit OTP from your email (or click **Resend code** if expired) and submit.
   - Confirm verification succeeds and navigates to `/app`.
   - Confirm a row in `public.profiles` was created with `role = 'client'` and `plan = 'free'` (even if Premium was selected in the UI).
5. **Login + Remember Me**:
   - Sign out from `/app/profile`, then go to `/login` and sign in with valid credentials.
   - With **Remember me** checked, confirm session persists in `localStorage`; with **Remember me** unchecked, confirm session is stored in `sessionStorage` only.
6. **Wrong password**:
   - Go to `/login` and enter a valid email with an incorrect password.
   - Confirm the real Supabase error is displayed and login is rejected.
7. **Protected route while logged out**:
   - While signed out, visit `/app`, `/app/profile`, or `/app/chat`.
   - Confirm immediate redirect to `/login`.
8. **Backend `/api/v1/auth/me` without token**:
   - Run `curl http://localhost:4000/api/v1/auth/me` (no `Authorization` header).
   - Confirm HTTP `401` is returned.
   - Run with a valid `Authorization: Bearer <access_token>` and confirm HTTP `200` returns the user's profile.
9. **Privilege escalation protection (RLS + trigger)**:
   - Using an authenticated user JWT (`supabase.from('profiles').update({ role: 'admin', plan: 'premium' }).eq('id', user.id)`), confirm the update **fails** (blocked by column grants and `guard_profile_role_plan` trigger).
   - Using the `service_role` client/SQL Editor, confirm updating `role` or `plan` **succeeds**.

---

## 5. Phase 1.5 Backend `curl` Test Steps

Replace `<CLIENT_TOKEN>`, `<ADMIN_TOKEN>`, and `<APPLICATION_ID>` with your own JWTs and application UUID.

### 1. Health check (200)
```powershell
curl.exe -i http://localhost:4000/health
```

### 2. Unauthenticated requests return `401`
```powershell
curl.exe -i http://localhost:4000/api/v1/auth/me
curl.exe -i http://localhost:4000/api/v1/advisors/application/me
curl.exe -i http://localhost:4000/api/v1/admin/applications
```

### 3. Client token on admin routes returns `403`
```powershell
curl.exe -i http://localhost:4000/api/v1/admin/applications `
  -H "Authorization: Bearer <CLIENT_TOKEN>"

curl.exe -i -X POST http://localhost:4000/api/v1/admin/notify/test-email `
  -H "Authorization: Bearer <CLIENT_TOKEN>" `
  -H "Content-Type: application/json" `
  -d "{}"
```

### 4. Client submits advisor application (`201`, duplicate pending -> `409`)
```powershell
curl.exe -i -X POST http://localhost:4000/api/v1/advisors/apply `
  -H "Authorization: Bearer <CLIENT_TOKEN>" `
  -H "Content-Type: application/json" `
  -d "{\"title\":\"Chartered Wealth Strategist\",\"expertise\":[\"Options\",\"Risk\"],\"years_experience\":8,\"bio\":\"Eight years advising retail and HNI portfolios on risk-defined options strategies.\",\"demo_license_no\":\"DEMO-ADV-001\"}"
```

### 5. Client checks own latest application (`200`)
```powershell
curl.exe -i http://localhost:4000/api/v1/advisors/application/me `
  -H "Authorization: Bearer <CLIENT_TOKEN>"
```

### 6. Admin lists & reviews applications (`200`)
```powershell
curl.exe -i "http://localhost:4000/api/v1/admin/applications?status=pending&limit=50&offset=0" `
  -H "Authorization: Bearer <ADMIN_TOKEN>"

curl.exe -i -X PATCH http://localhost:4000/api/v1/admin/applications/<APPLICATION_ID> `
  -H "Authorization: Bearer <ADMIN_TOKEN>" `
  -H "Content-Type: application/json" `
  -d "{\"decision\":\"approved\"}"
```

### 7. Admin sends test email to own verified email (`200`)
```powershell
curl.exe -i -X POST http://localhost:4000/api/v1/admin/notify/test-email `
  -H "Authorization: Bearer <ADMIN_TOKEN>" `
  -H "Content-Type: application/json" `
  -d "{\"subject\":\"Test\",\"text\":\"Plain-text test email\"}"
```

---

## 6. Phase 2 Backend (Advisor Directory & Seed Script)

### Seed 8 fictional demo advisors (requires `--confirm`)
```powershell
cd backend
npm run seed:demo -- --confirm
```

To remove seeded demo advisors (deletes only users whose email matches `demo-advisor-<n>@demo.invalid` AND whose advisor row has `is_demo = true`):
```powershell
cd backend
npm run seed:demo -- --remove --confirm
```

### `curl` Verification Steps

Replace `<CLIENT_TOKEN>`, `<ADVISOR_TOKEN>`, and `<ADVISOR_ID>` with your own values.

```powershell
# Public directory list (200)
curl.exe -i "http://localhost:4000/api/v1/advisors?page=1&limit=12"

# Filters & sorting (200)
curl.exe -i "http://localhost:4000/api/v1/advisors?category=options&price=mid&onlineOnly=true&sort=rating"

# Invalid query values (400)
curl.exe -i "http://localhost:4000/api/v1/advisors?category=invalid"
curl.exe -i "http://localhost:4000/api/v1/advisors?page=201"
curl.exe -i "http://localhost:4000/api/v1/advisors?limit=100"
curl.exe -i "http://localhost:4000/api/v1/advisors?onlineOnly=yes"

# Invalid UUID (400) & unknown advisor UUID (404)
curl.exe -i "http://localhost:4000/api/v1/advisors/not-a-uuid"
curl.exe -i "http://localhost:4000/api/v1/advisors/00000000-0000-0000-0000-000000000000"

# Advisor detail (200)
curl.exe -i "http://localhost:4000/api/v1/advisors/<ADVISOR_ID>"

# PUT /api/v1/advisors/me without token (401)
curl.exe -i -X PUT http://localhost:4000/api/v1/advisors/me `
  -H "Content-Type: application/json" `
  -d "{}"

# PUT /api/v1/advisors/me with client token (403)
curl.exe -i -X PUT http://localhost:4000/api/v1/advisors/me `
  -H "Authorization: Bearer <CLIENT_TOKEN>" `
  -H "Content-Type: application/json" `
  -d "{}"

# Advisor self profile & status update (200)
curl.exe -i http://localhost:4000/api/v1/advisors/me `
  -H "Authorization: Bearer <ADVISOR_TOKEN>"

curl.exe -i -X PATCH http://localhost:4000/api/v1/advisors/me/status `
  -H "Authorization: Bearer <ADVISOR_TOKEN>" `
  -H "Content-Type: application/json" `
  -d "{\"availability_status\":\"online\"}"
```
