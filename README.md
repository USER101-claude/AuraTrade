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
