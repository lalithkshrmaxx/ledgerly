# Ledgerly — Personal Expense Tracker

A modern, privacy-focused personal expense tracker built with **React**, **Vite**, **Capacitor (Android)**, and **Supabase (Postgres + Row Level Security + Google Auth)**.

## Download Android APK (v1.5)
- **[Download Ledgerly.apk (v1.5)](https://github.com/lalithkshrmaxx/ledgerly/raw/main/Ledgerly.apk)** (`versionCode 6`, Android 8.0+)
- Install on your Android phone, allow installing from unknown sources if prompted, and open Ledgerly.

## Features
- **Automatic Expense Tracking (Android):** Built-in on-device `NotificationListenerService` reads payment alerts from GPay, PhonePe, Paytm, BHIM, Amazon Pay, CRED, HDFC, SBI, ICICI, Axis, Kotak, and bank SMS alerts — automatically deducting expenses (or adding income), auto-categorizing merchants, and ignoring OTPs/promos/failed payments. Includes a built-in **Test Simulator**.
- **Email + Password Login (Live Now) & Google Login Ready:** Sign in or create an account with Email + Password right out of the box via Supabase Auth, plus native Android deep link (`com.ledgerly.expenses://login-callback`) for Google OAuth.
- **Overview Dashboard:** Total balance, monthly income & expenses, savings rate, 6-month cash flow bar chart, category donut chart, recent transactions, and budget watch.
- **Transactions:** Search, filter (month / all time, type, category), sort, add/edit/delete, and CSV export (with formula-injection neutralization).
- **Budgets:** Overall monthly budget bar + inline-editable per-category limits with over-budget warnings.
- **Analytics:** Daily spending trend, 6-month comparison, top spending categories, and payment method breakdown.
- **Offline-First + Cloud Sync:** Works offline via `localStorage` and syncs automatically to Supabase Postgres (per-user Row Level Security) when signed in.
- **Google Sign-In Ready:** Native Android deep link (`com.ledgerly.expenses://login-callback`) and PKCE OAuth flow built in.
- **Dark Mode, Multi-Currency & Backups:** INR (default), USD, EUR, GBP, JPY, JSON backup/import with strict schema validation, and CSV export.

## Local Development

```bash
npm install
cp .env.example .env   # Fill in your Supabase URL and publishable key
npm run dev
```

### Android Build (Capacitor)

```bash
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

The built APK is output to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Enabling Google Sign-In in Supabase
1. Create a **Web application** OAuth Client ID in [Google Cloud Console](https://console.cloud.google.com/apis/credentials) with Authorized redirect URI:
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
2. Enable **Google** under **Supabase Dashboard → Authentication → Providers** and paste the Client ID and Client Secret.
3. Add `com.ledgerly.expenses://login-callback` under **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.

## Security Notes
- Never commit `.env` files, service-role/secret keys, or release signing keystores (`.jks` / `.keystore`).
- Database tables (`transactions`, `budgets`, `user_settings`) enforce strict RLS (`TO authenticated`, `(select auth.uid()) = user_id`) with `anon`/`public` access revoked.
- Android `allowBackup` and `usesCleartextTraffic` are disabled.
- CSV export neutralizes leading formula characters (`=`, `+`, `-`, `@`, tab, CR).
