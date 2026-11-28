<div align="center">

# AURELI AI — `NEXUS v1.0.0`

### *"Beyond Answers. Towards Intelligence."*

**A unified, full-stack autonomous AI operating system combining multi-turn cognitive reasoning, real-time streaming chat, 4K AI image synthesis, conversational voice interaction, and enterprise-grade security.**

**Architected & Founded by Sachin Sharma**

[![Next.js](https://img.shields.io/badge/Next.js-15.5-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=for-the-badge&logo=threedotjs)](https://threejs.org/)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Capabilities](#key-capabilities)
- [System Architecture](#system-architecture)
- [Directory Structure](#directory-structure)
- [Tech Stack](#tech-stack)
- [Environment Configuration](#environment-configuration)
- [Getting Started](#getting-started)
- [API Endpoints Overview](#api-endpoints-overview)
- [Security Architecture](#security-architecture)
- [Documentation](#documentation)

---

## Overview

**AURELI AI** eliminates AI tool fragmentation by unifying deep multi-turn reasoning, live web grounding, 4K image generation, and real-time voice interaction inside a single, ultra-fast workspace powered by **`NEXUS v1.0.0`**.

Unlike static FAQ wrappers or single-turn chatbots, AURELI is engineered with:
- **Real LLM Streaming + Autonomous Fallback**: Connects directly to Google Gemini (`@google/genai`) when configured, with seamless failover to the built-in `NEXUS v1.0.0` Cognitive Synthesizer.
- **Multilingual Fluency**: Natively understands and responds in **English**, **Hinglish** (Roman Hindi), and **Devanagari Hindi**—mirroring the user's language automatically.
- **Zero-Lag 60/120 FPS UI**: Throttled Three.js WebGL rendering, `100dvh` locked chat shell, `requestAnimationFrame` auto-scrolling with manual scroll-up awareness, and tactile bottom-to-top card fill animations.

---

## Key Capabilities

### 1. `NEXUS v1.0.0` Cognitive Chat & Reasoning Engine
- **Context-Aware Multi-Turn Memory**: Resolves pronouns, tracks active topics and code blocks across turns, and persists user preferences.
- **Non-Repetitive Multi-Angle Synthesis**: Dynamically rotates cognitive lenses (Architectural, First-Principles, Practical Analogy, Trade-Offs) so responses never feel canned or repetitive.
- **Silent Multi-Source Grounding**: Queries Google Custom Search, Google News RSS, Wikipedia REST API, DuckDuckGo Knowledge Graph, and the internal Knowledge Vault in parallel (`<= 3.5s` timeout) to ground answers silently without cluttering the UI.
- **Dynamic Next-Step Command Chips**: Automatically generates 3–4 unique, clickable follow-up commands below each AI response tailored to the topic, code, or comparison just discussed.
- **Smart Auto-Scroll & Jump-to-Latest**: Follows streamed Markdown/code responses via `requestAnimationFrame`, immediately pauses when the user scrolls up to read history, and surfaces a floating **Jump to latest** button.

### 2. AI Image Generation Studio (`4K UHD`)
- **Cloudflare Workers AI Primary (`@cf/black-forest-labs/flux-1-schnell`)**: Server-side integration handling binary & base64 responses, timeouts, and explicit HTTP `401`/`403`/`429`/`500` error reporting.
- **Configurable Provider Abstraction**: Supports switching via `IMAGE_PROVIDER` (`auto`, `cloudflare`, `pollinations`) without touching frontend code.
- **Sharp Lanczos3 Upscaling & Watermarking**: Supports `HD`, `FHD`, `2K`, and `4K` targets across `1:1`, `16:9`, `9:16`, `4:3`, and `21:9` aspect ratios, with clean & watermarked exports.

### 3. Real-Time Conversational Voice Mode
- Integrated Web Speech API recognition and markdown-cleaned speech synthesis (`src/lib/voice/`) for hands-free interaction.

### 4. Luxury Dark Editorial UI & 3D Engine
- **Instant-Load 3D Hero (`AureliHero3D`)**: Luminous CSS/SVG orb backdrop at `t = 0ms`, HiDPI smart antialiasing, DPR capped at `1.5`, `IntersectionObserver` viewport pausing, `visibilitychange` tab freezing, and full WebGL resource `.dispose()` cleanup.
- **Bento Intelligence Grid**: Interactive cards with `.card-fill-hover` bottom-to-top gradient sweeps and progressive content reveal.

---

## System Architecture

```mermaid
flowchart TD
    Client["Next.js 15 App Router UI (Chat, Dashboard, Studio, Overview)"] --> MW["Edge Security Middleware"]
    MW --> API["API Route Handlers (Zod Validated + Rate Limited)"]

    API --> Planner["Adaptive Response Planner"]
    Planner --> Search["Multi-Source Search Router (Google / Wiki / DDG / Vault)"]
    Planner --> Router["Unified Model Router"]

    Router -->|"Valid API Key"| Gemini["Google Gemini Streaming (@google/genai)"]
    Router -->|"Autonomous Fallback"| Nexus["NEXUS v1.0.0 Cognitive Synthesizer"]

    API --> ImgGen["Image Provider Engine (Cloudflare Workers AI / Pollinations)"]
    ImgGen --> Sharp["Sharp Lanczos3 Upscaler & Watermark"]

    API --> DB["Prisma ORM + MySQL 8.0+"]
    API --> Vault["AES-256-GCM API Key Vault"]
```

---

## Directory Structure

```text
aureli-ai/
├── config/
│   ├── env/                    # Organized environment files (.env, .env.local, .env.example)
│   └── load-env.cjs            # Zero-dependency env loader for Next.js & Prisma CLI
├── docs/
│   ├── AGENT.md                # Master architectural blueprint & upgrade roadmap
│   └── IMPLEMENTATION_STATUS.md
├── prisma/
│   └── schema.prisma           # MySQL database schema (Users, Conversations, Images, Subscriptions)
├── public/
│   ├── images/                 # Optimized UI, Bento, Card, Mascot & Founder assets
│   └── uploads/                # User avatars & generated image storage boundary
├── src/
│   ├── middleware.ts           # Edge security headers & path-traversal protection
│   ├── app/                    # Next.js 15 App Router pages & REST/SSE API routes
│   ├── components/             # React UI, 3D WebGL canvas, Markdown & Image Studio components
│   ├── config/                 # Plan tiers (FREE, PRO, ENTERPRISE) & env validation
│   └── lib/
│       ├── ai/                 # Model router, Gemini/Groq providers, NEXUS synthesizer, Knowledge Vault
│       ├── animations/         # GSAP animation utilities
│       ├── cache/              # Bounded TTL/LRU caches
│       ├── documents/          # PDF, DOCX, XLSX parsers
│       ├── search/             # Multi-source Google & web grounding router
│       ├── security/           # Auth, HMAC sessions, AES-256-GCM encryption, sliding-window rate limiter
│       └── voice/              # Speech recognition & synthesis cleaners
├── tests/                      # Integration & accuracy evaluation suites
├── next.config.ts              # Security headers (CSP, HSTS, XFO) & env bootstrap
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15.5 (App Router), React 19, TypeScript 5.8 |
| **Styling & Motion** | Tailwind CSS 3.4, GSAP 3.15, Lucide Icons, Three.js WebGL |
| **AI & Reasoning** | `@google/genai` (Gemini 2.5/2.0 Flash), `NEXUS v1.0.0` Autonomous Engine |
| **Image Generation** | Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`), Sharp 0.35 (Lanczos3) |
| **Database & ORM** | MySQL 8.0+, Prisma ORM 6.19 |
| **Validation & Security** | Zod 4.1, AES-256-GCM Encryption, Sliding-Window Rate Limiter, CSP/HSTS |

---

## Environment Configuration

All environment templates and files live in `config/env/`. Copy `config/env/.env.example` to `config/env/.env` and configure your keys:

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | MySQL 8.0+ connection string (`mysql://USER:PASSWORD@localhost:3306/aureli_ai`) |
| `AUTH_SECRET` | Minimum 32-character secret for signing session cookies |
| `ENCRYPTION_SECRET` | 32-byte hex key for AES-256-GCM user API key encryption |
| `GEMINI_API_KEY` | Google AI Studio API key (`AIza...`) for live Gemini streaming |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Account ID for Workers AI image generation |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token with Workers AI permissions |
| `IMAGE_PROVIDER` | Image backend selector: `auto`, `cloudflare`, or `pollinations` |
| `IMAGE_MODEL` | Cloudflare image model (default: `@cf/black-forest-labs/flux-1-schnell`) |
| `GOOGLE_SEARCH_API_KEY` | Optional Google Custom Search JSON API key |
| `GOOGLE_SEARCH_ENGINE_ID` | Optional Google Programmable Search Engine ID |
| `APP_URL` | Base application URL (default: `http://localhost:3001`) |
| `RAZORPAY_*` / `STRIPE_*` | Optional payment gateway credentials for `PRO` & `ENTERPRISE` tiers |

---

## Getting Started

### Prerequisites
- **Node.js** `18.18+` or `20+`
- **MySQL** `8.0+` running locally or remotely

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp config/env/.env.example config/env/.env

# 3. Generate Prisma client & push schema to MySQL
npm run db:generate
npx prisma db push

# 4. Start the development server (port 3001)
npm run dev
```

Open `http://localhost:3001` in your browser.

### Production Build & Type Check

```bash
# Strict TypeScript verification (must exit 0)
npx tsc --noEmit

# Production build
npm run build
npm run start
```

---

## API Endpoints Overview

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/ai/chat` | `POST` | SSE streaming AI chat with multi-source grounding & memory |
| `/api/images/generate` | `POST` | Rate-limited AI image generation (Cloudflare Workers AI / Sharp 4K) |
| `/api/images/enhance-prompt` | `POST` | Optional AI prompt enhancement for image studio |
| `/api/conversations` & `[id]` | `GET/POST/PATCH/DELETE` | User-scoped conversation persistence & management |
| `/api/auth/login`, `signup`, `me`, `logout` | `POST/GET` | Session authentication & profile hydration |
| `/api/providers` | `GET/POST` | Encrypted AES-256-GCM user API key management |
| `/api/files/upload` & `/api/uploads/[...path]` | `POST/GET` | Path-validated document parsing & static upload serving |

---

## Security Architecture

- **Edge & HTTP Headers**: `next.config.ts` and `src/middleware.ts` enforce `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **Rate Limiting**: Bounded sliding-window rate limiter (`src/lib/security/rate-limit.ts`) protects expensive AI and image endpoints (`HTTP 429` + `Retry-After`).
- **Encryption & Secrets**: User-supplied API keys are encrypted at rest with **AES-256-GCM**; all server secrets remain strictly server-side and are excluded from Git via `.gitignore`.
- **Input & Path Safety**: All API inputs are validated with **Zod**, and file access routes enforce strict `path.resolve` boundary checks against directory traversal.

---

## Documentation

- [Architecture & Upgrade Blueprint](docs/AGENT.md)
- [Render Deployment Guide](docs/RENDER_DEPLOYMENT_GUIDE.md)

---

<div align="center">
  <strong>Architected & Crafted by Sachin Sharma</strong><br/>
  <sub>AURELI AI • NEXUS v1.0.0</sub>
</div>
