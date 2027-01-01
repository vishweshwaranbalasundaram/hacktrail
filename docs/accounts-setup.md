# Turning on email login and reminder emails

Everything is free. It takes about 20 minutes. Until you finish, the site
works as before and saved events stay in each visitor's browser.

## 1. Gmail app password (for sending email)

Use the HackTrail Gmail account (hacktrailsupport@gmail.com, or any Gmail you control that isn't your personal one). If you use a different address, use it everywhere below.

1. Sign in to that Google account → **Manage your Google Account → Security**.
2. Turn on **2-Step Verification** if it's off (Google requires it for app passwords).
3. Open **App passwords** (search "App passwords" in the account settings), create one named `HackTrail`, and copy the 16-character password. Keep it private.

Why Gmail and not a mail service: free mail services can't reliably deliver
mail "from" a gmail.com address to Gmail inboxes. Sending through Gmail itself
passes Gmail's checks. Gmail allows about 500 emails a day; the job caps itself at 400.

## 2. Supabase project (login + database)

1. Create a free account at supabase.com and a **New project** (region: Mumbai / `ap-south-1`). Save the database password somewhere safe.
2. **SQL Editor → New query**: paste all of `supabase/schema.sql` from this repo and press **Run**.
3. **Authentication → Sign In / Providers → Email**: make sure Email is turned on.
4. **Authentication → Emails → SMTP Settings**: turn on **Custom SMTP** and fill in:
   - Sender email: `hacktrailsupport@gmail.com`, Sender name: `HackTrail`
   - Host: `smtp.gmail.com`, Port: `587`
   - Username: `hacktrailsupport@gmail.com`, Password: the app password from step 1
   (Supabase's built-in mailer only sends to your own team's addresses, so this step is what lets visitors sign in.)
5. **Authentication → Emails → Templates → Magic Link**: so the one-time-code sign-in works, make the email show the 6-digit code. Replace the body with:
   ```html
   <h2>Your HackTrail sign-in code</h2>
   <p>Enter this code on HackTrail: <b style="font-size:22px;letter-spacing:4px">{{ .Token }}</b></p>
   <p>Or tap to sign in on this device: <a href="{{ .ConfirmationURL }}">Sign in to HackTrail</a></p>
   <p>If you didn't ask for this, you can ignore this email.</p>
   ```
   Keep "Confirm signup" and "Reset Password" as they are (they already contain the right link).
6. **Authentication → Sign In / Providers → Email**: set the minimum password length to 8, and keep "Confirm email" on so new accounts prove they own the address.
7. **Authentication → URL Configuration**:
   - Site URL: `https://hacktrail.vercel.app`
   - Redirect URLs: add `https://hacktrail.vercel.app/**` and `https://hacktrail-git-*-dragon-boosters.vercel.app/**` (for previews)
8. **Project Settings → API**: copy the **Project URL**, the **anon public** key and the **service_role** key.
   The service_role key is a secret: it only goes into GitHub secrets, never into the website files.

## 3. Paste the public keys into the site

Edit `config.js` and fill in:

```js
window.HACKTRAIL_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR-ANON-PUBLIC-KEY"
};
```

The anon key is designed to be public; the database rules in `schema.sql`
only let each signed-in user see and change their own rows.

## 4. Add the secrets for the reminder job

GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**. Add:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL from step 2.8 |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key from step 2.8 |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `hacktrailsupport@gmail.com` |
| `SMTP_PASS` | the Gmail app password |
| `MAIL_FROM` | `HackTrail <hacktrailsupport@gmail.com>` |

The daily job (Actions → Refresh hackathon data) refreshes listings and then
sends reminders. To test right away, open that workflow and press **Run workflow**.

## What users get

- **Sign in** from the button at the top right: email + password, a 6-digit email code, or the one-tap link in that email. New users can create an account; "Forgot password?" emails a reset link that opens a "Set a new password" screen on the site.
- **Profile settings:** name, college, city, state, graduation year, online/offline preference, interests and a GitHub/portfolio link; a button that filters the page to their state and interests; email settings; change password; sign out; delete account.

- Only users who tick a box get email. Both boxes start unticked.
- **Deadline reminders:** one email 3 days and one 1 day before the last date to apply for each event they saved.
- **Monday email:** up to 15 new events from the past week for the state/category/level they chose.
- Every email has an unsubscribe link (`unsubscribe.html`), plus a List-Unsubscribe header.

A free Supabase project pauses after a week with no activity; the daily
reminder job reads the database every day, which keeps it awake.
