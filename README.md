# AI Career Coach (Supabase Backend)

AI career coaching app built with Next.js, Tailwind, Supabase Auth + Database, Gemini, and Inngest.

## Prerequisites

- Node.js 18+
- npm
- A Supabase project
- A Gemini API key

## Environment

Create `.env.local` in the project root using values from `.env.example`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

## Database Setup

1. Open your Supabase SQL editor.
2. Run the SQL in `supabase/schema.sql`.
3. In Supabase Auth, enable Email/Password sign-in.

## Install and Run

```bash
npm install
npm run dev
```

App runs at `http://localhost:3000`.

## Validation Checklist

1. Sign up at `/sign-up`.
2. Complete onboarding.
3. Verify dashboard insights load.
4. Save a resume.
5. Generate a cover letter.
6. Run an interview quiz and review history.
