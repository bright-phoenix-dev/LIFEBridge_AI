# Sahayak — Emergency Information Assistant for India

Sahayak turns messy, unstructured emergency reports (text, photos, screenshots, or voice notes in English, Hindi, or Hinglish) into a structured situation analysis, a prioritised action checklist, verified resource links, and a shareable report—while keeping an offline-capable, zero-AI fallback always available.

> **Safety Notice:** If anyone is in immediate danger, call emergency services first (**112** in India).

## Problem
During local emergencies (floods, fires, road accidents, medical incidents), people often send fragmented messages, blurry photos, or panicked voice notes across chat apps. Responders and neighbours struggle to extract urgency, risks, next steps, and reliable helpline contacts without falling for unverified forwarded numbers.

## Features by Requirement
- **Smart Input:** Accepts text (EN/HI/Hinglish), up to 3 client-downscaled EXIF-stripped JPEG images (max 1280px), a browser-recorded voice note (max 60s), and optional place name or coarse 2-decimal coordinates.
- **AI Analysis:** Single multimodal server-side Gemini call with strict Zod output validation, prompt-injection delimiters, phone-number stripping, confidence score, evidence quotes, unknowns, and 1-time follow-up re-run.
- **Action Planner:** Priority-ordered immediate actions ("Call 112 now" forced first for critical urgency), next steps, "what NOT to do", escalation triggers, and a tick-off checklist.
- **Resource Connection:** Curated local directory (`src/data/resources.ts`) mapped strictly by resource type—never AI-generated phone numbers—plus source URLs, `lastVerified` dates, unverified banners, map searches, and on-device local contacts.
- **Smart Reporting:** Plain-text export for WhatsApp/SMS (EN/HI), print/PDF stylesheet, JSON download, and local-only IndexedDB history with a "Delete all my data" button.
- **Bilingual Accessibility:** Full English and Hindi (Devanagari) UI, `<html lang>` sync, WCAG 2.1 AA light/dark contrast, 375px mobile-first layout, keyboard navigation, and reduced-motion support.

## Architecture & Stack
- **Frontend:** React, TypeScript (strict), Vite, Zod, IndexedDB
- **Backend:** Single Vercel serverless function (`api/analyze.ts`) + `api/_lib/*`
- **Testing:** Vitest, React Testing Library, `vitest-axe`, Playwright + `@axe-core/playwright`

```mermaid
flowchart LR
  User["Mobile / Desktop Browser\n(EN / HI · Text, JPEG, Audio)"] --> SPA["React SPA + IndexedDB"]
  SPA -->|"POST /api/analyze"| Fn["Serverless Function\n(Zod + Rate Limit + Delimiters)"]
  Fn -->|"1 Multimodal Call"| Gemini["Gemini API\n(Server Key Only)"]
  Fn -->|"Sanitized JSON"| SPA
  SPA -->|"Resource Types Only"| Dir["src/data/resources.ts\n(Verified Directory)"]
  Fn -.->|"401/404/429/502/504"| Fallback["Deterministic 7-Category\nOffline Checklist"]