# AGENT.md — AURELI Platform (`NEXUS v2.0.0`) Master Architecture & Upgrade Blueprint

> **Founder, CEO & Principal Systems Architect:** Sachin Sharma  
> **Platform:** AURELI AI  
> **Central Agent Engine:** `NEXUS v2.0.0` (100% Self-Contained Autonomous Cognitive Intelligence)  
> **Philosophy:** *"Beyond Answers. Towards Intelligence."*  
> **Target Status:** Ultra-Fast, Zero-Lag, Production-Grade Architecture, Non-Repetitive Multilingual Reasoning

---

## 1. Executive Summary & Core Objectives

This master document serves as the single source of truth for upgrading the entire AURELI platform. It addresses the key limitations identified during rigorous usage:

1. **AI Question Answering & Reasoning Deficiency**: The AI currently falls back to repetitive or identical responses ("sahi se jawab nhi de rha, questions sahi se samajh nhi rha, answers same de rha hai"). This document details the exact root-cause fix, dynamic semantic intent parsing, and deep contextual knowledge expansion.
2. **UI/UX Design & Visual Modernization**: Upgrading Overview, Dashboard, Cards, and Contact pages with a luxury dark editorial theme, 3D custom PNG imagery, and bottom-to-top color-fill hover transitions with progressive content reveal.
3. **Ultra-Fast Speed & Zero-Lag Performance**: Eliminating browser lag by throttling WebGL/Three.js render loops (DPR capping at 1.5, viewport auto-pause via `IntersectionObserver`, background tab freezing via `visibilitychange`), implementing dynamic code splitting, and eliminating layout shifts (`CLS = 0`).
4. **Codebase Hygiene & Folder Restructuring**: Deleting orphan files in the project root (e.g., loose images), cleaning up legacy assets, and standardizing the directory layout.
5. **Debug Errors & Zero-Error Guarantee**: Enforcing strict TypeScript validation (`npx tsc --noEmit`) and strict port 3000/3001 cleanup policies.
6. **Frontier Enhancements**: Proactive additions including an Omnibar / Command Palette (`Ctrl + K`), simulated streaming tokens, local IndexedDB persistence, and interactive code rendering.

---

## 2. Pillar 1: AI Reasoning & Q&A Intelligence Engine Overhaul

### 2.1 The Root Cause Analysis (Why Answers Were Repetitive)
In `src/lib/ai/autonomous-intelligence.ts`, any query that does not trigger a rigid regex branch or an exact keyword match falls through to lines 920–1004. This fallback section used a static modulo arithmetic hash (`perspectiveMode = queryHash % 4`) to output pre-written, generic perspective text:
- *Hindi:* "1. मुख्य सिद्धांत: आवश्यक घटकों को मॉड्यूलर और स्पष्ट भागों में विभाजित करके समझें..."
- *Hinglish:* "1. Core Structure: Is topic ko clean aur modular parts me divide karke samajhna sabse effective hota hai..."
- *English:* "1. Core Principle: Break the topic into decoupled, verifiable components for clarity..."

Because these templates contained zero dynamic answers to the actual question, the user experienced the AI as "repetitive, unresponsive, and lacking real knowledge".

### 2.2 Semantic Intent & Question Type Deconstruction
The upgraded `NEXUS v2.0.0` reasoning engine must implement a **Dynamic Multi-Pass Intent Classifier** that operates before any response generation:

```mermaid
flowchart TD
    UserQuery["User Input Query"] --> LangDetector["Multilingual Detector (Hindi, Hinglish, English)"]
    LangDetector --> ContextResolver["Conversation History & Pronoun Resolver"]
    ContextResolver --> IntentClassifier{"Intent & Entity Classifier"}
    
    IntentClassifier -->|"Code / Bug / Implementation"| CodeEngine["Dynamic Code Synthesizer (TypeScript, Python, Rust, SQL)"]
    IntentClassifier -->|"Definition / Concept"| ConceptEngine["Factual Definition & Core Mechanics"]
    IntentClassifier -->|"Comparison (vs / अंतर)"| MatrixEngine["Structured Trade-off Matrix"]
    IntentClassifier -->|"How-To / Step-by-Step"| ActionEngine["Actionable Execution Protocol"]
    IntentClassifier -->|"Why / Root Cause"| FirstPrinciplesEngine["First-Principles Causal Analysis"]
    IntentClassifier -->|"Platform / Founder"| IdentityEngine["Sachin Sharma / Aureli Platform Grounding"]
    
    CodeEngine --> FinalOutput["Dynamic Response Formatter (Zero-Boilerplate)"]
    ConceptEngine --> FinalOutput
    MatrixEngine --> FinalOutput
    ActionEngine --> FinalOutput
    FirstPrinciplesEngine --> FinalOutput
    IdentityEngine --> FinalOutput
```

### 2.3 Intent Categories & Exact Response Blueprints

| Intent Category | Trigger Patterns | Output Blueprint | Tone & Formatting |
| :--- | :--- | :--- | :--- |
| **Code & Architecture** | `code`, `function`, `api`, `component`, `hook`, `bug`, `error`, `script`, `algorithm` | 1. Direct explanation of approach.<br>2. Full, runnable, copy-pasteable code block with language tags.<br>3. Key edge cases and performance notes. | Zero fluff. Clean syntax highlighting. |
| **Concept & Definition** | `what is`, `define`, `meaning of`, `kya hai`, `kisko kehte hain`, `परिभाषा` | 1. Precise 1-sentence definition.<br>2. Core operating mechanism (how it works).<br>3. Real-world industry application. | Clear headings, bulleted technical properties. |
| **Comparison & Trade-off** | `vs`, `versus`, `difference`, `fark`, `behtar kaun`, `तुलना`, `अंतर` | 1. Executive verdict.<br>2. Markdown table comparing speed, memory, complexity, and ecosystem.<br>3. When to use X vs when to use Y. | Balanced, structured, and opinionated. |
| **Step-by-Step Guide** | `how to`, `kaise karein`, `steps`, `procedure`, `तरीका`, `गाइड` | 1. Prerequisites.<br>2. Numbered chronological steps with exact commands or code.<br>3. Verification check to prove success. | Action-oriented, concise. |
| **Why & Root Cause** | `why`, `kyun`, `reason`, `cause`, `failure`, `क्यों`, `कारण` | 1. The fundamental underlying constraint.<br>2. The mechanical causal chain.<br>3. The optimal solution/prevention. | First-principles logic. |
| **Founder & Identity** | `founder`, `ceo`, `sachin sharma`, `who made you`, `kisne banaya` | Strict grounding: **Sachin Sharma** is the Founder, CEO & Principal Systems Architect of AURELI. | Authoritative, appreciative, accurate. |

### 2.4 Multilingual Dynamic Fluency
- **Hindi (Devanagari)**: Must produce natural, grammatically rich Hindi. Never use raw English transliterated words when authentic technical or conversational Hindi fits best.
- **Hinglish**: Modern Indian developer tone ("Aapke code me async/await handler ko wrap karna hoga taaki unhandled promise rejections na aayein"). Natural, friendly, and deeply technical.
- **English**: Concise, authoritative, elegant prose. No markdown clutter (`**` on every word).

### 2.5 Knowledge Base Expansion
Expand `FOUNDATIONAL_KNOWLEDGE_BASE` and domain modules across:
1. **Frontier AI & ML**: Transformer architectures, speculative decoding, KV-cache optimization, LoRA/QLoRA fine-tuning, flash-attention, multimodal embeddings.
2. **Full-Stack & Systems**: Next.js 15 App Router, React 19 Server Components, SSR vs SSG vs ISR, WebSockets, Redis caching, Tailwind CSS v4, Postgres/Prisma database indexing.
3. **Cybersecurity & Cryptography**: Zero-trust architecture, AES-256-GCM, HMAC token verification, CSP headers, rate-limiting algorithms (Token Bucket, Leaky Bucket).
4. **DevOps & Cloud**: Docker multi-stage builds, Kubernetes pod scheduling, CI/CD pipelines, edge networks, reverse proxies (Nginx/Caddy).
5. **Indian Technology & Global General Knowledge**: ISRO space missions, UPI architecture, global computing history, physics, mathematics, and philosophy.

### 2.6 Anti-Repetition Session Memory
To guarantee that the user never sees identical answers for similar inquiries:
- Store a rolling window of recent response signatures `sessionSignatures: Set<string>`.
- If a proposed response template shares >60% token overlap with any response in the last 10 turns, force the synthesizer to switch perspective angle, utilize alternative analogies, or demonstrate a different coding example.

---

## 3. Pillar 2: UI/UX Master Overhaul & Visual Modernization

### 3.1 Design Philosophy: Luxury Dark Editorial
The visual signature of AURELI must reflect high craft, precision, and restrained luxury:
- **Base Canvas**: Deep obsidian `#07090E` and rich slate `#0D1117`.
- **Card Surfaces**: Translucent dark glass `rgba(13, 17, 23, 0.75)` with hairline borders `rgba(255, 255, 255, 0.08)` and subtle top specular highlight.
- **Accents**: Muted cyan/emerald glowing borders and warm gold indicators for active system status.
- **Typography**: Inter / Geist Sans for razor-sharp readability, JetBrains Mono for code blocks.

### 3.2 Card Bottom-to-Top Fill Hover Animation Architecture
Every feature card across the Overview and Landing pages must implement the dynamic bottom-to-top fill hover effect:

```css
/* Card Base */
.card-tactile {
  position: relative;
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(13, 17, 23, 0.7);
  backdrop-filter: blur(12px);
  transition: border-color 0.4s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.4s cubic-bezier(0.16, 1, 0.3, 1),
              transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

/* Bottom-to-Top Gradient Layer */
.card-fill-hover {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(14, 165, 233, 0.18) 0%,
    rgba(99, 102, 241, 0.12) 50%,
    transparent 100%
  );
  transform: translateY(100%);
  transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: none;
  z-index: 1;
}

.card-tactile:hover .card-fill-hover {
  transform: translateY(0%);
}

/* Progressive Reveal Content */
.card-reveal-content {
  opacity: 0.85;
  transform: translateY(6px);
  transition: opacity 0.35s ease, transform 0.35s ease;
  z-index: 2;
  position: relative;
}

.card-tactile:hover .card-reveal-content {
  opacity: 1;
  transform: translateY(0);
}
```

### 3.3 Overview & Bento Grid 3D Custom PNG Visuals
The Overview cards must replace flat icon boxes with tactile 3D renders located in `public/images/cards/`:
1. `card-nexus-core.png` — Multi-dimensional glowing neural nexus core.
2. `card-vision-studio.png` — 4K optical camera sensor and prism beam.
3. `card-voice-matrix.png` — Holographic frequency waveform sphere.
4. `card-knowledge-vault.png` — Cybernetic multi-layered knowledge cube.
5. `card-security-shield.png` — High-tech cryptographic security medallion.
6. `card-speed-engine.png` — Ion thruster sub-second velocity icon.

### 3.4 Dashboard Evolution
- **Header Telemetry**: Live status pill ("NEXUS v2.0.0 Online • Sub-Second Latency • 0% GPU Throttling").
- **Dynamic Quick Action Tiles**: Instant triggers for "Generate Code", "System Architecture", "Multilingual Chat", "4K Image Studio", and "Voice Session".
- **Real-Time Token & Memory Monitor**: Visual bar depicting memory usage and context window consumption.
- **Thread Navigator**: Seamless history drawer with search, tag filters, and pinned discussions.

### 3.5 Contact Page & Footer Polish
- **Contact Desk**: Refined glassmorphism form with real-time field validation, animated focus indicators, and direct submit state.
- **Ambient Footer**: Grounded with `public/images/backgrounds/footer-aurora-v2.png` displaying subtle atmospheric northern lights behind navigational links, status badges, and the founder trademark: *"Architected & Crafted by Sachin Sharma"*.

### 3.6 Profile & Avatar Studio
- Integrated 512x512 canvas square crop modal (`AvatarCropModal.tsx`) with real-time pan/zoom, circular boundary mask, and instant local storage persistence.

---

## 4. Pillar 3: Ultra-Fast Performance, 60/120 FPS & Zero-Lag Strategy

### 4.1 Three.js & WebGL 3D Engine Throttle
To prevent GPU overheating and eliminate frame drops:
1. **DPR Capping**: Enforce `Math.min(window.devicePixelRatio, 1.5)`. Never allow DPR = 2.0 or 3.0 on 4K/Retina displays for WebGL canvases.
2. **IntersectionObserver Viewport Pausing**: Pause the Three.js `requestAnimationFrame` loop whenever the canvas scrolls out of the active viewport.
3. **Visibility API Freeze**: Automatically suspend all rendering and particle updates when the user switches browser tabs (`document.hidden`).
4. **Resource Deallocation**: Invoke `.dispose()` on all geometries, materials, and textures when components unmount to prevent GPU VRAM leaks.

```typescript
// Production Three.js Loop Optimization Pattern
useEffect(() => {
  let isVisible = true;
  let rafId: number;

  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
  }, { threshold: 0.05 });

  if (containerRef.current) observer.observe(containerRef.current);

  const handleVisibility = () => {
    isVisible = !document.hidden;
  };
  document.addEventListener('visibilitychange', handleVisibility);

  const animate = () => {
    if (isVisible) {
      renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(animate);
  };
  animate();

  return () => {
    cancelAnimationFrame(rafId);
    observer.disconnect();
    document.removeEventListener('visibilitychange', handleVisibility);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}, []);
```

### 4.2 Dynamic Code Splitting
Heavy interactive components must never block initial page hydration. Load them lazily using Next.js `dynamic`:
- `AureliHero3D` (Three.js WebGL canvas) -> `dynamic(() => import('./AureliHero3D'), { ssr: false })`
- `CosmicStarfield` (Particle background) -> `dynamic(() => import('./CosmicStarfield'), { ssr: false })`
- `AvatarCropModal` (Canvas manipulation) -> `dynamic(() => import('../profile/AvatarCropModal'), { ssr: false })`

### 4.3 Asset Optimization & Zero CLS
- **Dimensions**: All `next/image` tags must specify exact `width`, `height`, and modern `sizes` parameters to eliminate Cumulative Layout Shift (`CLS = 0`).
- **Priority Loading**: Hero background assets and primary logos use `priority={true}`. All below-the-fold card images use `loading="lazy"`.

### 4.4 Hardware-Accelerated Animations
- Strictly animate GPU-composite properties: `transform: translate3d(x, y, 0)`, `transform: scale()`, and `opacity`.
- **Never** animate layout reflow properties: `height`, `width`, `top`, `bottom`, `left`, `right`, or `margin`.

---

## 5. Pillar 4: Codebase Hygiene, Folder Restructuring & Asset De-cluttering

### 5.1 Redundant Asset Purge
1. **Root Directory Cleanliness**: Remove loose photo files such as `PHOTO ONE.jpg` from the project root (all founder media is safely housed in `public/images/founder/sachin-sharma.jpg`).
2. **Public Directory Pruning**: Audit and prune oversized temporary test renders in `public/uploads/generated/` that exceed 8MB each, retaining only essential optimized WebP/PNG assets.

### 5.2 Standardized Directory Layout

```
d:\aureli-ai-project\aureli-ai\
├── src/
│   ├── app/                    # Next.js 15 App Router Routes
│   │   ├── (auth)/             # Login, Signup, Reset Password
│   │   ├── about/              # Founder & Platform Architecture
│   │   ├── contact/            # Modernized Contact Desk
│   │   ├── dashboard/          # Central Intelligence Workspace
│   │   ├── pricing/            # Tier Configurations & Checkout
│   │   ├── layout.tsx          # Root Layout & Font Definitions
│   │   └── page.tsx            # High-Conversion Landing Page
│   ├── components/             # Reusable UI & Layout Components
│   │   ├── 3d/                 # Three.js Canvases & Particle Fields
│   │   ├── cards/              # Tactile Fill-Hover Bento Cards
│   │   ├── dashboard/          # Telemetry, Sidebar, Navigators
│   │   ├── profile/            # AvatarCropModal & User Settings
│   │   ├── Footer.tsx          # Aurora Background Footer
│   │   └── Navbar.tsx          # Floating Glass Navigation Bar
│   ├── config/                 # Static Plans, System Tokens & Metadata
│   ├── lib/                    # Core Infrastructure & Business Logic
│   │   ├── ai/                 # NEXUS Autonomous Intelligence Engine
│   │   │   ├── knowledge/      # Knowledge Vault & Domain Modules
│   │   │   ├── router/         # Semantic Intent & Language Routers
│   │   │   └── autonomous-intelligence.ts # Master Cognitive Synthesizer
│   │   ├── animations/         # GSAP & Smooth Animation Utilities
│   │   ├── auth/               # Secure Session Management & HMAC
│   │   └── db/                 # Prisma & Persistent Storage
│   └── styles/                 # Global Design Tokens & Tailwind CSS
└── public/                     # Optimized Static Assets
    ├── images/
    │   ├── backgrounds/        # Aurora & Nebula Background Art
    │   ├── cards/              # 3D Custom PNG Icon Artworks
    │   └── founder/            # Sachin Sharma Official Photography
    └── uploads/                # User Content Storage Boundary
```

---

## 6. Pillar 5: Debug Errors, Resilience & Zero-Error Protocol

### 6.1 Strict Verification Mandate
Every edit, migration, or refactor must conclude with an automated verification cycle:
1. `npx tsc --noEmit` — Must exit with code `0` and 0 errors.
2. Background Process Hygiene — Ensure no rogue node processes occupy port `3000` or `3001` upon task completion. Run port validation commands to guarantee clean ports.

### 6.2 Defensive Architecture Rules
- All API route handlers must validate incoming request payloads with Zod schemas.
- All file reads and image uploads must enforce strict boundary checks (`path.resolve` validation against unauthorized directory traversal).
- Never allow unhandled promise rejections or raw stack traces to escape into client responses.

---

## 7. Pillar 6: Assistant-Recommended Frontier Upgrades

### 7.1 Global Omnibar / Command Palette (`Ctrl + K` / `Cmd + K`)
Implement a keyboard-first command bar providing instant navigation across:
- Instant model switching (Reasoning vs Vision vs Speed mode).
- Quick navigation (Overview, Dashboard, Settings, Profile, Contact).
- Knowledge search across conversation history.

### 7.2 Simulated Token Streaming (Server-Sent Events Feel)
For offline and autonomous queries, simulate a smooth typewriter streaming effect (20–40ms interval) to provide human-paced cognitive pacing and visual delight without UI freezing.

### 7.3 Offline Conversation Persistence via IndexedDB
Store chat conversations and generated image history in client-side IndexedDB alongside local JSON caching, providing instant zero-latency loads when refreshing the dashboard.

### 7.4 Micro-Interactions & Tactile Audio Cues
Incorporate subtle, optional Web Audio API click and hover tones (gentle 440Hz sine sweeps with low volume `0.02`) on card interaction to deliver a tactile hardware-grade digital feel.

### 7.5 Interactive Code Playground & Markdown Copy Studio
Enhance code block rendering with language badge, line count, 1-click clipboard copy with animated checkmark feedback, and an optional "Run Code" preview for HTML/JS snippets.

---

## 8. Master Execution & Implementation Roadmap

```mermaid
flowchart LR
    Phase1["Phase 1: AI Reasoning & Knowledge Engine"] --> Phase2["Phase 2: UI/UX & Card Hover Animations"]
    Phase2 --> Phase3["Phase 3: WebGL & Speed Optimizations"]
    Phase3 --> Phase4["Phase 4: Clutter Cleanup & Directory Polish"]
    Phase4 --> Phase5["Phase 5: Final Zero-Error Verification"]
```

1. **Step 1: Overhaul `autonomous-intelligence.ts`**:
   - Replace lines 920–1004 with the dynamic semantic intent router.
   - Connect queries directly to deep domain knowledge, code generation, and factual breakdowns.
   - Verify non-repetitive answers across Hindi, Hinglish, and English.
2. **Step 2: Polish Overview & Dashboard UI**:
   - Verify bottom-to-top `.card-fill-hover` transitions on all cards.
   - Ensure all 3D PNG icons load smoothly with zero layout shift.
3. **Step 3: WebGL Engine Throttling**:
   - Apply DPR limits and `IntersectionObserver` auto-pause in `AureliHero3D.tsx`.
4. **Step 4: Clean Legacy Files**:
   - Remove `PHOTO ONE.jpg` from the root directory.
5. **Step 5: Full TypeScript & Process Audit**:
   - Run `npx tsc --noEmit` and confirm zero errors.
   - Confirm all dev ports are clean.

---

## 9. `NEXUS v2.1` Upgrade Tasks — Dynamic Next-Step Commands, Deep Knowledge, Zero Repetition & Instant 3D Loading

This section defines the exact engineering tasks to be executed next across chat intelligence, knowledge depth, and Overview 3D startup speed.

### 9.1 Task 1: Dynamic Context-Aware Next-Step Commands in Chat (`follow-up-engine.ts` + `chat/page.tsx`)
- **Problem**: Chat replies either lack clickable next-step actions or show static, repetitive follow-up suggestions.
- **Required Changes**:
  1. Upgrade `src/lib/ai/knowledge/follow-up-engine.ts` to analyze the user's latest prompt, detected intent (`code`, `concept`, `comparison`, `how-to`, `research`, `image`), and the AI's generated response.
  2. Dynamically synthesize **3–4 unique, context-specific Next-Step Command chips** for every single turn (e.g., for a Python API answer: *"Add Redis rate limiting"*, *"Write unit tests in pytest"*, *"Compare FastAPI vs Express"*; for a concept: *"Show a real-world architecture diagram"*, *"Explain edge cases & limitations"*, *"Convert explanation to Hindi/Hinglish"*).
  3. Never repeat the same generic next-step commands across consecutive messages.
  4. Render clickable Next-Step Command pills directly beneath each AI response in `src/app/chat/page.tsx` that immediately trigger the selected follow-up command.

### 9.2 Task 2: Advanced Multi-Domain Knowledge & Proper Explanations (`knowledge-vault.ts` + `domains/*`)
- **Problem**: Certain technical, scientific, and real-world topics need deeper, Principal-level accuracy and practical examples.
- **Required Changes**:
  1. Expand domain modules under `src/lib/ai/knowledge/domains/` with deeper coverage of:
     - **AI & Agents**: MCP (Model Context Protocol), ReAct / Plan-Execute agents, KV-cache optimization, GraphRAG, Eval-driven development, Speculative Decoding.
     - **Full-Stack & Systems**: Distributed caching, PostgreSQL indexing & query plans, WebSockets/SSE backpressure, Next.js 15 PPR & Server Actions, Docker multi-stage builds.
     - **Science, Math & Everyday Concepts**: Clear first-principles explanations, formulas, and practical analogies.
  2. Ensure every explanation includes **what it is**, **how it works internally**, **real-world examples/code**, and **advantages vs. trade-offs**.

### 9.3 Task 3: Independent Thinking & Zero-Repetition Guarantee (`nexus-synthesizer.ts` + `model-router.ts`)
- **Problem**: When answering similar or repeated questions, the AI must not fall back to identical phrasing or static templates.
- **Required Changes**:
  1. Enforce semantic intent deconstruction before any generation (`intent`, `language`, `conversation history`, `novelty seed`).
  2. Ensure `NexusAutonomousEngine` and `nexus-synthesizer.ts` dynamically vary openings, structural angles, analogies, and code examples on every turn, and never copy-paste raw knowledge vault blocks verbatim.
  3. Maintain strict language mirroring (**English**, **Hinglish**, **Devanagari Hindi**).

### 9.4 Task 4: Instant-Load Overview 3D Engine (`AureliHero3D.tsx` + `LandingPage.tsx`)
- **Problem**: The 3D WebGL canvas on the Overview page (`AureliHero3D`) takes noticeable time to initialize and render on initial page load.
- **Required Changes**:
  1. **Instant Visual Placeholder**: Render a lightweight CSS/SVG luminous orb backdrop immediately at `t = 0ms` behind the WebGL mount so there is zero blank space while Three.js initializes.
  2. **Priority Dynamic Import & Preload**: Use `next/dynamic` with `ssr: false` and trigger chunk preloading on mount/idle so the JS bundle is ready immediately.
  3. **Fast WebGL Scene Boot**:
     - Reduce initial geometry subdivision / particle count (`60` lightweight points) and avoid heavy synchronous shader compilation stalls.
     - Use `antialias: false` on high-DPI screens (`devicePixelRatio > 1`) with `Math.min(window.devicePixelRatio, 1.5)` for faster GPU frame setup.
     - Defer non-critical pointer-parallax listeners until after the first rendered frame (`requestAnimationFrame`).
  4. **Strict Verification**: Confirm `npx tsc --noEmit` exits with `0` errors and measure clean first-frame readiness.
