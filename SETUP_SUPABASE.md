# Awutuman Preparatory School: Supabase setup (works from a phone)

Use your browser in **Desktop site** mode for Supabase, GitHub and Vercel.

## 1. Create the Supabase project
1. Go to **supabase.com** and sign in with GitHub.
2. **New project**. Name: `awutuman`. Make up a strong **database password** and save it. Region: **West EU (London)** or **Central EU (Frankfurt)**. Plan: **Free**.
3. Wait about 2 minutes until the project is ready.

## 2. Run the SQL scripts (in order)
Where: Supabase → **SQL Editor** → **New query** → paste → **Run**. Do one script at a time. Each should end with "Success".

Easiest copy method on a phone: open the file on GitHub (repo → `database` folder), tap the file, then the **Copy raw file** icon, then paste it into Supabase.

| Order | File | What it does |
|---|---|---|
| 1 | `01_tables.sql` | Creates all tables |
| 2 | `02_security.sql` | Sign-up roles and who can see what |
| 3 | `03_functions_storage_realtime.sql` | Add-teacher function, photo storage, live updates |
| 4 | `04_starter_data.sql` | Classes, subjects, FAQs |
| 5 | `05_make_me_admin.sql` | Makes you the first admin (see step 5) |

Running a script twice is safe.

## 3. Login settings
Supabase → **Authentication**:
- **URL Configuration** → Site URL: `https://YOUR-SITE.vercel.app` → Redirect URLs: add `https://YOUR-SITE.vercel.app/**`.
- **Sign In / Providers → Email → Confirm email**:
  - Supabase's built-in email is for testing only and is very limited, so for the first tests turn **Confirm email OFF**.
  - Before going live, connect a free email sender (Authentication → SMTP Settings, e.g. Brevo or Resend) and turn **Confirm email ON**.
  - With it OFF, anyone who knows a staff email could register with it first and receive that staff role. So with it OFF, register staff right after inviting them.

## 4. Connect the website (Vercel)
1. Supabase → **Project Settings → API**. Copy the **Project URL** and the **anon / publishable key**.
2. Vercel → your project → **Settings → Environment Variables**. Add:
   - `REACT_APP_SUPABASE_URL` = the Project URL
   - `REACT_APP_SUPABASE_ANON_KEY` = the anon key
3. Vercel → **Deployments → Redeploy** (the keys are only read when the site is built).

## 5. Become the admin
1. Open script `05_make_me_admin.sql` on GitHub, copy it, and **edit the email and name at the top** before running it in Supabase.
2. It works before or after you sign up. Then sign up on the website with that same email and log in at `/login`.

## 6. Add staff
- **Add teacher** (Dashboard → Teachers): copy the sign-up link shown and send it to the teacher. They register with that exact email and become a teacher automatically.
- **Staff invitations**: the same idea for admins and other staff.

## Notes
- **Free plan pause:** Supabase pauses free projects after 7 days of no activity. Open the dashboard and tap **Restore** to wake it. For a live school site, plan to move to the paid plan.
- **Backups:** the free plan has no automatic backups. Use Database → Backups, or export tables to CSV from time to time.
- **Passwords:** "Forgot password" emails need the email sender from step 3 to work reliably.
