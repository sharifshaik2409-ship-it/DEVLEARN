# DEVPATH

**Learn Smart. Build Skills. Become Job Ready.**

DEVPATH is a responsive student developer career platform built with React, TypeScript, Tailwind CSS, Express, Firebase Authentication, Cloud Firestore, Gemini (`gemini-helium`), and YouTube Data API v3.

## Features Included

- **20 Official Career Pathways & Roadmaps** (Software, Data, AI, Cloud, Security, Mobile, Design, Product Management, Database) with non-programming tracks for UI/UX Designer and Product Manager
- **13 Programming Languages** with concepts, roadmaps, official docs, projects, interview Q&A, and accurate career mappings
- **Individual Skill Learning Pages** with completion tracking, personal notes, practice exercises, and multilingual tutorials
- **YouTube Learning Academy** (`English`, `Hindi`, `Telugu`) using real YouTube Data API v3 search, caching, request deduplication, quota tracking, and optional Gemini metadata ranking
- **Resume Library & Builder** with 16 original role-specific samples, 4 ATS-readable templates, transparent formatting checklist, AI feedback, PDF export (print), and editable `.docx` export
- **Student Workspace**: Dashboard, My Progress, Saved Resources, Profile & Preferences
- **DEVPATH AI Career Assistant**: Multi-turn guidance in English, Hindi, or Telugu via server-side Gemini Interactions API
- **Career Comparison** (side-by-side without fabricated salary numbers)
- **Interview Preparation** with role/category filtering and progress tracking
- **Protected Admin Console**: Add custom career roles without editing code, approve curated YouTube videos, review contact messages, and view daily API quota counters

## Environment Setup

Configure secrets in Google AI Studio (**Settings → Secrets**) or `.env` locally (never commit real secrets):

- `GEMINI_API_KEY`: Required for DEVPATH AI Career Assistant, resume feedback, and Gemini video ranking.
- `YOUTUBE_API_KEY`: Optional YouTube Data API v3 key (free tier: 10,000 units/day; each search costs ~100 units, mitigated by a 6-hour server cache). Without it, DEVPATH clearly displays the setup requirement and links directly to live YouTube search rather than fabricating videos.

## Firebase Security & Quotas

- Firestore database config lives in `firebase-applet-config.json`.
- Security rules live in `firestore.rules` and follow strict owner isolation, server timestamp validation, immutable IDs/roles/plan tiers, and default-deny catch-all rules.
- Free-tier Enterprise Firestore limits reset daily at midnight Pacific (50k read units, 40k write units). Queries are bounded with `limit(...)`.
- Only Google Sign-In is enabled by default on newly provisioned projects. To enable Email/Password registration and login, turn it on in **Firebase Console → Authentication → Sign-in method**.

## Scripts

- `npm run dev` — Starts Express server with Vite middleware on port 3000
- `npm run build` — Builds production frontend bundle to `dist/`
- `npm run lint` — Runs TypeScript type checking (`tsc --noEmit`)
