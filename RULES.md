Understood.

Safety & Trust: Never fabricate contacts—map AI-selected resource types strictly to src/data/resources.ts, strip phone-like strings from AI text, label all output "AI-generated, unverified" with evidence/confidence/unknowns, put "Call 112 now" first for life-threatening cases, forbid diagnosis/facial identification, and always include the emergency services disclaimer.

Code Quality: Enforce strict TypeScript (no any), small single-purpose modules (<200 lines) and functions (<60 lines), TSDoc on exports, zero-warning ESLint (jsx-a11y) and Prettier, no dead code, one AI service/server handler, and shared Zod schemas.

Security: Keep the Gemini key server-side only, validate all inputs/outputs with Zod, wrap user text in delimiters against prompt injection, render AI text as plain text only, apply rate limits, security headers, and safe error mapping (401/404/429/502/504), and generate fake test keys at runtime.

Efficiency: Downscale images (~1280px JPEG) and cap audio client-side, use one multimodal Gemini call per analysis, cache identical requests, set timeouts under maxDuration with fallbacks, lazy-load heavy code, and verify Lighthouse 90+ on mobile and desktop with real runs.

Testing & Accessibility: Maintain 80%+ coverage (no 0% files) using Vitest, Playwright, and golden scenarios with a mocked Gemini API; meet WCAG 2.1 AA (light/dark, non-color urgency cues, keyboard/ARIA/focus/reduced-motion, hi/en lang attributes, 375px mobile-first).

Scope & Workflow: Build only the 6 core Sahayak features (Smart Input, AI Analysis, Action Planner, Resource Connection, Smart Reporting, Hindi/English), plan first and pause at checkpoints, configure GEMINI_MODEL centrally (max 2 real API calls with full request/response transparency), keep the main-only repo under 10 MB, and always show raw command output.