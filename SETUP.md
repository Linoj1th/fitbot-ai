# FitBot Setup Guide

A personal mobile-first weight loss chatbot web app built with Next.js 16, Supabase, and Recharts.

## Tech Stack
- **Next.js 16** (App Router, webpack mode)
- **TypeScript**
- **Tailwind CSS v4**
- **Supabase** (Auth + PostgreSQL)
- **Recharts** (charts)
- **OpenRouter API** (AI chatbot — add later)

---

## Step 1 — Install Dependencies

```bash
cd D:\fitbot
npm install
```

---

## Step 2 — Set Up Supabase

1. Go to [https://supabase.com](https://supabase.com) and create a free account
2. Create a new project (choose any region)
3. Wait for the project to be ready (~2 minutes)
4. Go to **Settings → API** and copy:
   - `Project URL`
   - `anon public` key

---

## Step 3 — Configure Environment Variables

Copy `.env.local.example` to `.env.local`:

```bash
# Windows
copy .env.local.example .env.local
```

Edit `.env.local` and fill in your Supabase values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenRouter (leave empty for now — app works without it)
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openai/gpt-3.5-turbo
```

---

## Step 4 — Set Up the Database

1. In your Supabase project, go to **SQL Editor**
2. Click **New query**
3. Copy the entire contents of `supabase-schema.sql` and paste it
4. Click **Run**

This creates:
- `profiles` table
- `food_logs` table
- `exercise_logs` table
- `weight_logs` table
- `chat_messages` table
- Row Level Security (RLS) policies for all tables
- Auto-create profile trigger on user signup

---

## Step 5 — Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

1. Click **Sign up** to create an account
2. Go to **Settings** (⚙️ icon) to set up your profile
3. Enter your age, height, current weight, goal weight, and activity level
4. The app calculates your daily calorie target automatically

---

## Step 6 — Enable Supabase Email Auth

In Supabase dashboard:
1. Go to **Authentication → Providers**
2. Make sure **Email** is enabled
3. For local testing, go to **Authentication → Email Templates** and set "Confirm email" to OFF (skip email confirmation during development)

---

## Step 7 — Add OpenRouter API Key (later)

1. Go to [https://openrouter.ai](https://openrouter.ai) and create an account
2. Get an API key
3. Add to `.env.local`:
   ```env
   OPENROUTER_API_KEY=sk-or-v1-...
   OPENROUTER_MODEL=openai/gpt-3.5-turbo
   ```
4. Restart the dev server — chatbot will use real AI

---

## Deploy to Vercel

1. Push your code to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial fitbot setup"
   git remote add origin https://github.com/yourusername/fitbot.git
   git push -u origin main
   ```

2. Go to [https://vercel.com](https://vercel.com) and import your GitHub repo

3. Add environment variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENROUTER_API_KEY` (when ready)
   - `OPENROUTER_MODEL`

4. Click **Deploy**

The `vercel.json` file is already configured to use `next build --webpack` for compatibility.

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # Login & Register pages
│   ├── (app)/           # Protected app pages
│   │   ├── dashboard/   # Main dashboard with charts
│   │   ├── food/        # Food calorie log
│   │   ├── exercise/    # Exercise log
│   │   ├── weight/      # Weight log with chart
│   │   ├── chat/        # AI chatbot
│   │   └── settings/    # Profile & goals setup
│   └── api/chat/        # OpenRouter API route
├── components/
│   ├── BottomNav.tsx    # Mobile bottom navigation
│   └── WeeklyChart.tsx  # Weekly deficit bar chart
├── lib/
│   ├── foods.ts         # Sri Lankan food calorie database
│   ├── exercises.ts     # Exercise MET values
│   ├── calculations.ts  # BMR, TDEE, deficit formulas
│   └── supabase/        # Supabase client setup
└── types/index.ts       # TypeScript types
```

---

## Calorie Targets

| Goal | Deficit | Formula |
|------|---------|---------|
| 0.5 kg/week | 550 kcal/day | 0.5 × 7700 ÷ 7 |
| 0.75 kg/week | 825 kcal/day | 0.75 × 7700 ÷ 7 |
| 1 kg/week | 1100 kcal/day | 1 × 7700 ÷ 7 |

## Exercise Formula

```
Calories burned = MET × Weight (kg) × Time (hours)
```

Example: Walking 30 min at medium pace
```
3.5 (MET) × 87 (kg) × 0.5 (hours) = 152 kcal
```

---

## Food Database (Sri Lankan)

| Food | Calories | Serving |
|------|----------|---------|
| Rice | 206 kcal | 1 cup cooked |
| Egg | 78 kcal | 1 large |
| Bread Slice | 79 kcal | 1 slice |
| Banana | 89 kcal | 1 medium |
| Milk Tea | 60 kcal | 1 cup |
| Chicken Curry | 280 kcal | 1 serving |
| Fish Curry | 200 kcal | 1 serving |
| Parippu | 230 kcal | 1 cup |
| Kottu | 550 kcal | 1 plate |
| Fried Rice | 300 kcal | 1 cup |
| Roti | 100 kcal | 1 piece |
| String Hoppers | 65 kcal | 1 piece |
| Pittu | 200 kcal | 2 pieces |
| Vadai | 110 kcal | 1 piece |
| Samosa | 130 kcal | 1 piece |
