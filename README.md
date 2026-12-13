# LifeBridge AI

A Gemini-powered assistant that turns messy emergency reports (text, photos, voice notes, in Hindi or English) into a structured situation analysis, a prioritised action plan, verified-resource links and a shareable report.

**Live:** https://life-bridge-ai-nine.vercel.app
**Repo:** https://github.com/bright-phoenix-dev/LIFEBridge_AI

## Problem
In emergencies, information is scattered across voice notes, photos, screenshots and chat messages. People struggle to understand the situation, find the right help and act in time.

## Features (by requirement)
- **Smart input:** text, photos and voice notes; Hindi, English and Hinglish.
- **AI analysis:** Gemini classifies the category and urgency, with confidence, evidence quotes from the user's own input, unknowns and follow-up questions. Always labelled "AI-generated, unverified".
- **Action planner:** step-by-step immediate actions, next steps, what NOT to do, and escalation triggers.
- **Resource connection:** resource types chosen by the AI are mapped by code to a curated local directory (national emergency numbers with source and verification status). The AI never supplies phone numbers; any number-like text in AI output is stripped.
- **Smart reporting:** structured, shareable report in English or Hindi, saved on the device only.
- **Works without AI:** a 7-category offline fallback (flood, accident, medical, missing person, fire, food shortage, public safety) with curated safety steps, shown automatically if the AI fails, is slow or hits quota. A Call 112 action is always visible.

## Architecture
Browser (React + TypeScript) -> one serverless function `api/analyze.ts` (Vercel) -> Gemini API.
The API key exists only in the server environment. Reports are stored in IndexedDB; there are no accounts.

## Tech stack
Vite, React, TypeScript (strict), Zod, IndexedDB, Vitest, Testing Library, Playwright, axe-core, ESLint (strict + jsx-a11y), Prettier. Model: `gemini-3.1-flash-lite` by default, overridable with `GEMINI_MODEL`.

## Setup
    npm install
    cp .env.example .env     # add GEMINI_API_KEY at the project root (never committed)
    npm run dev

| Variable | Required | Description |
|---|---|---|
| GEMINI_API_KEY | Yes (for AI) | Google AI Studio key, read only on the server |
| GEMINI_MODEL | No | Model name, default gemini-3.1-flash-lite |
| GEMINI_TIMEOUT_MS | No | Upstream timeout, kept below the function's maxDuration (25 s) |

Commands: `npm test`, `npm run test:coverage`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npx playwright test`.

## Quality and safety
- Zod validation on client and server; user content is wrapped in delimiters and treated as untrusted data (prompt-injection defence); AI output is schema-validated and rendered as plain text.
- Safe error mapping (429 usage limit, 404 model unavailable, 401 key, 502 bad AI output, 504 timeout) with fallback to the offline checklist; rate limiting; security headers and a CSP checked in a real browser (zero CSP errors in the E2E run).
- Measured: 16 test files, 77 tests passing, 94.39% statement coverage (96.03% lines), including `api/`. One Playwright test covers the full flow at 375px with axe-core in light and dark mode.
- Model configuration lives in one module; thinking settings are chosen per model family.

## Limitations (honest)
- AI output can be wrong and is never treated as confirmed fact. This is not medical or legal advice. If anyone is in immediate danger, call emergency services first.
- Emergency numbers in `src/data/resources.ts` are the standard national numbers and carry a verification flag and source URL; confirm them against official sources before relying on them.
- The rate limiter is in-memory and resets when the serverless instance recycles; the free Gemini tier has daily quotas.
- Local and state-level contacts are not invented: the app points users to their official district or state authority instead.