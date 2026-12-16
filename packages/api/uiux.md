> **AI Agent Rules (apply before reading this file)**
> 1. **Human in the loop** — State your understanding, confirm before starting, checkpoint after every step, never apply changes without explicit approval.
> 2. **Reflect before responding** — Re-read relevant spec files, check consistency, flag assumptions and new decisions. Full rules: `specs/AGENT-RULES.md`

---

# UI/UX Specification

**Sources:** `docs/extracted/uiux-mobile.md` (31 mobile screen designs), `docs/extracted/fsd.md`, `docs/extracted/prd.md`, `specs/mission.md`
**Platforms:** Web (Next.js — student, teacher, admin portals) · Android (React Native + Expo — parent app)
**Design tool:** Figma (shared team library)

---

## 1. Design Language

### 1.1 Color Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--color-bg-primary` | `#E8F4FD` | Page/screen background (light sky blue) |
| `--color-surface` | `#FFFFFF` | Cards, modals, input fills |
| `--color-surface-muted` | `#F5F6FA` | Secondary cards, table rows |
| `--color-brand-blue` | `#1A2B8C` | Headings, brand text, nav active state |
| `--color-cta-orange` | `#F5A623` | Primary CTA buttons, progress bars, highlight text |
| `--color-text-body` | `#6B7280` | Body / secondary text (medium grey) |
| `--color-text-heading` | `#1A2B8C` | Page headings |
| `--color-error` | `#EF4444` | Inline field errors, OTP failure, destructive states |
| `--color-success` | `#10B981` | Success states, OTP timer, step completion |
| `--color-border` | `#D1D5DB` | Input field borders (default state) |
| `--color-border-focus` | `#1A2B8C` | Input field borders (focused state) |
| `--color-xp-gold` | `#F59E0B` | XP bar fill, streak flame, badge highlight |

> **Dark mode:** Dark theme tokens must be defined in W2 (design system v1). Token names stay the same; values swap. FE1 must consume only CSS/JSON tokens — no hardcoded hex values in component code.

---

### 1.2 Typography

| Level | Weight | Size (web / mobile) | Color | Usage |
|-------|--------|---------------------|-------|-------|
| **H1** | Bold | 36px / 32sp | `--color-text-heading` | Page titles, section headers |
| **H2** | Bold | 28px / 26sp | `--color-text-heading` | Section headings |
| **H3** | SemiBold | 22px / 20sp | `--color-text-heading` | Card titles, subsections |
| **Body** | Regular | 16px / 16sp | `--color-text-body` | Paragraphs, list items |
| **Caption** | Regular | 13px / 13sp | `--color-text-body` | Labels, timestamps, XP values |
| **Button** | Bold | 16px / 16sp | `#FFFFFF` | CTA button text |
| **Link** | Regular | 16px / 16sp | `--color-brand-blue` | Secondary CTAs, nav links |

**Font family:** System font stack preferred (Inter or Roboto for web; system UI for mobile). Confirm with UX in W2.

---

### 1.3 Spacing & Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 8px | Chips, tags |
| `--radius-md` | 12px | Cards, modals |
| `--radius-lg` | 16px | Input fields |
| `--radius-pill` | 32px | Primary CTA buttons, progress pills |
| `--spacing-xs` | 4px | Icon gap, inline spacing |
| `--spacing-sm` | 8px | Field label gap |
| `--spacing-md` | 16px | Card padding, section gap |
| `--spacing-lg` | 24px | Section margins |
| `--spacing-xl` | 40px | Page section gaps |

---

### 1.4 Iconography

- **Style:** Outline, minimal, single-stroke (Lucide icon set — already in FE1 stack)
- **Size:** 20px (inline/nav), 24px (action icons), 32px (featured/empty states)
- **Color:** Inherits text color; use `--color-cta-orange` for active/interactive icons

---

### 1.5 Illustration System

| Asset | Description | Format | Used In |
|-------|-------------|--------|---------|
| **Edibot — Biplane** | Edi riding biplane in clouds | Lottie / static 3D render | Mobile welcome screen |
| **Edibot — Happy/Standing** | Arms raised, cheerful | Lottie / static 3D render | Registration, success screens |
| **Edibot — Globe Dome** | Edi inside a glass globe on a pedestal | Static 3D render | Edibot intro screen |
| **Edibot — Domain Costume** | Edi in domain-specific suit (astronaut, farmer, doctor, soldier, scientist, engineer, pilot) | Static 3D render per domain (7 variants) | Edi-Quest result screen |
| **Edibot — Hint** | Edi pointing with lightbulb | Lottie | In-project hint widget |
| **Edibot — Warning** | Edi with caution hand raised | Lottie | Error/alert states |
| **Edibot — Celebrate** | Edi with confetti/stars | Lottie | XP milestone, badge earned |
| **Domain 3D Characters** | Domain-themed robot/character per question | Static 3D render (7 variants) | Edi-Quest question screens |
| **3D Rocket Launch** | Rocket with stars and clouds | Lottie | Registration success screen |
| **3D Shield/Lock** | Security shield with lock | Static 3D render | Forgot password screen |

> All Lottie files delivered by UX to FE1/MOB as `.json`. Static renders delivered as `.webp` (web) and `.png` (mobile). No SVG for 3D renders.

---

### 1.6 Motion & Animation

| Interaction | Duration | Easing | Notes |
|-------------|----------|--------|-------|
| Page transitions | 250ms | ease-in-out | Slide or fade between routes |
| Modal open/close | 200ms | ease-out / ease-in | Scale + opacity |
| Button press | 80ms | ease-in | Scale down 0.97 |
| Skeleton shimmer | 1.5s loop | linear | All loading states |
| XP bar fill | 600ms | ease-out | On XP award event |
| Badge earned animation | 800ms | spring | Lottie Edibot celebrate |
| 3D scene load fade-in | 400ms | ease-out | After Three.js canvas ready |
| Progress bar advance | 300ms | ease-in-out | Edi-Quest, step indicator |
| Toast notification | 300ms in / 200ms out | ease-in-out | Auto-dismiss after 4s |

**Library:** Framer Motion (web), React Native Animated / Reanimated (mobile).

---

## 2. Component Library

### 2.1 Buttons

| Variant | Background | Border | Text | Radius | Usage |
|---------|-----------|--------|------|--------|-------|
| **Primary** | `--color-cta-orange` | none | White bold | `--radius-pill` | Main CTA (Start, Next, Submit) |
| **Secondary** | Transparent | 2px `--color-brand-blue` | Brand blue | `--radius-pill` | Alt actions (Retake, Cancel) |
| **Destructive** | `--color-error` | none | White bold | `--radius-pill` | Delete, remove actions |
| **Ghost** | Transparent | none | Brand blue | `--radius-md` | Inline text actions, links |
| **Icon Button** | Transparent | none | — | circle | Toolbar actions (close, back) |

- All primary buttons: full-width on mobile, auto-width (min 160px) on web
- Disabled state: 40% opacity, `cursor-not-allowed`

---

### 2.2 Input Fields

- **Shape:** Rounded rectangle (`--radius-lg`)
- **Fill:** White (`--color-surface`)
- **Border:** Default `--color-border` → Focus `--color-border-focus` (blue) → Error `--color-error` (red)
- **Label:** Above field, caption size, body color
- **Error text:** Inline below field, `--color-error`, caption size — **not** toast/banner
- **Password field:** Show/hide toggle (eye icon, right side)
- **Dropdown fields:** Native bottom-sheet picker on mobile; shadcn/ui Select on web

---

### 2.3 Cards

| Type | Padding | Radius | Shadow | Usage |
|------|---------|--------|--------|-------|
| **Content card** | 16px | `--radius-md` | `0 2px 8px rgba(0,0,0,0.08)` | Project cards, course cards |
| **Stat card** | 12px | `--radius-md` | none | XP value, streak, badge count |
| **Info card** | 16px | `--radius-md` | `0 1px 4px rgba(0,0,0,0.06)` | Edibot hint, status messages |
| **Glass card** | 16px | `--radius-md` | blur(12px) + `rgba(255,255,255,0.6)` | Edibot globe dome intro |

---

### 2.4 Progress Indicators

| Type | Usage |
|------|-------|
| **Step pill bar** | Top of multi-step flows (Registration, Edi-Quest); filled = done/current, grey = remaining |
| **XP progress bar** | Student dashboard; orange fill, shows level and XP label |
| **Horizontal progress bar** | Course module completion; teal/green fill |
| **Circular ring** | Compact XP display in mobile My Own Space; stroke animation |

---

### 2.5 Modals & Drawers

- **Modal:** Center-anchored, `--radius-md`, 80% max-width, dim overlay (40% black)
- **Bottom sheet (mobile):** Slides up from bottom; used for dropdowns, quick actions, confirmations
- **Dismiss:** Click outside or × icon; pressing Android back dismisses
- **Animation:** Scale + opacity (modal); translate-Y (bottom sheet)

---

### 2.6 Badges & Tags

- **XP badge:** Gold circle with XP value, Edibot icon
- **Domain badge:** Domain color background, domain icon + name
- **Achievement badge:** Hexagonal shape, metallic gradient, achievement icon — 3D render delivered by UX
- **Grade tag:** Pill shape, brand-blue bg, white text — e.g., "Gr. 8"
- **Domain tag:** Pill shape, domain-specific accent color

---

### 2.7 Toast / Notification Snackbar

- **Position:** Top-right (web), top-centre (mobile)
- **Variants:** Success (green), Error (red), Info (blue), Warning (amber)
- **Auto-dismiss:** 4 seconds; user can close manually
- **Max visible:** 3 stacked; oldest dismisses first

---

### 2.8 Skeleton Loading States

- All content areas must show skeleton screens while data loads — **no spinners**
- Skeleton color: `#E5E7EB` with shimmer animation
- Match exact layout of the loaded content (same card shape, same number of lines)

---

## 3. Screen Inventory

### 3.1 Mobile App (Android — React Native + Expo)

All 31 screens from `docs/edinnoverse-uiux-mobile/` cover the **Auth + Registration + Edi-Quest** flows.

#### Auth & Registration (Screens 1–11)

| # | Screen | Key Elements | Notes |
|---|--------|-------------|-------|
| 1 | **Welcome** | Edibot biplane, "HELLO EXPLORER", orange "Start Learning" CTA | First screen on app open |
| 2 | **Login** | Email + Password inputs, show/hide, "Forget Password?" link, Register link | White top / gradient blue bottom |
| 3 | **Forgot Password** | 3D shield illustration, email field, "Continue" CTA | Enter email → receive reset link |
| 4 | **Start Registration** | Role select: "Register as Student" / "Register as Teacher" (both orange CTA buttons) | Role selection before form loads |
| 5 | **Student Reg — Step 1** | Name, Email, Country dropdown, Contact (country code), Password, Confirm Password | "Hello Student!" heading |
| 6 | **Student Reg — Step 2** | Gender, Grade, State, District (cascade), School Name (optional) | State → District dependency |
| 7 | **Teacher Registration** | Name, Email, Country, Contact, Password, Confirm Password | "Hello Educators!" heading |
| 8 | **OTP Verify** | 4-digit input boxes, 15-min countdown (green), Resend link, Verify CTA | |
| 9 | **OTP Failure** | Same as OTP screen; all digits red; inline error text | |
| 10 | **Registration Success** | 3D rocket launch, "Registration Successful", step pill 2/2 | Auto-advance or tap-to-continue |
| 11 | **Form Error State** | Inline red border + error text per field (email, contact, password mismatch) | No toast — error is inline |

#### Dropdown States (Screens 12)

| # | Screen | Notes |
|---|--------|-------|
| 12 | **Dropdown open/closed pairs** | Gender, Grade, State, District — native bottom-sheet picker; 4 field types × 2 states = 8 screen captures |

#### Edibot Intro & Edi-Quest (Screens 13–17)

| # | Screen | Key Elements | Notes |
|---|--------|-------------|-------|
| 13 | **Edibot Intro — Option 1** | Glass globe Edibot, "Hello, I am Edibot", "CONTINUE" CTA | Light blue gradient |
| 14 | **Edibot Intro — Option 2** | Full-bleed Edibot, speech bubble, "Swipe to get started" | More immersive alt style |
| 15 | **Edi-Quest Start** | 3D question marks, "EDI-QUEST" card, "Start the quiz" CTA | Interest Finder entry |
| 16 | **Edi-Quest Question** | Back arrow, progress bar (orange), question text, domain 3D character, 4 answer option buttons | Domain character changes per question |
| 17 | **Edi-Quest Result** | Domain name in large orange text, Edibot in domain costume, "Lets go" CTA, retake link | Interest Map seeding moment |

> **Screens NOT yet designed** (Figma to be completed by UX, Sprint 2 onwards — see Section 3.2)

---

### 3.2 Web App (Next.js — Student, Teacher, Admin)

These screens are **not yet designed** as of Sprint 1. UX delivers them progressively from W3 onwards. Listed here as the full target screen inventory for the Figma design handover.

#### Auth (Web)

| Screen | Role | Notes |
|--------|------|-------|
| Login | All roles | Email + password; Cognito SSO button |
| Register (Student) | Student | 2-step form; same fields as mobile |
| Register (Teacher) | Teacher | School code entry on step 2 |
| Forgot Password | All roles | Email → reset link flow |
| OTP Verify | All roles | 4-digit input; 15-min timer |

#### Student — Home & Navigation

| Screen | Notes |
|--------|-------|
| Student Home Dashboard | XP bar, streak, Interest Map sector, 7 planet nav icons, Edibot widget |
| Interest Map Visualization | Radar/sector chart of student's domain scores; update history |

#### Student — Course Planet

| Screen | Notes |
|--------|-------|
| Course Planet Home | Domain-filtered module grid |
| Module Detail | Lessons list with completion state |
| Lesson Viewer | Video player + progress; PDF/content viewer |
| Quiz Engine | MCQ + timer; results screen with XP award |
| Assignment Submission | File/text submission + confirmation |

#### Student — DIY Virtual Lab

| Screen | Notes |
|--------|-------|
| Project Catalog | Grade × domain filter; project cards (BOM, kit type, domain tag) |
| Project Detail | Steps overview, BOM, wiring diagram preview, "Start Project" CTA |
| **Project Workspace (5 tabs)** | The core DIY experience — see below |
| → **Simulate tab** | 3D arena view (Three.js canvas); arena selection; robot/device running in scene |
| → **Blocks tab** | Blockly workspace; full toolbox (Pins, Logic, Loops, Sensors, Actuators, I2C, UART); generated code preview |
| → **Circuit tab** | Wiring diagram view; component pin connections; color-coded wires |
| → **Code tab** | Monaco editor; C++ / Python toggle; compile + run |
| → **ML tab** | ML Studio: data collection, labeling, training progress, model export |
| Open Project / Sandbox | Same workspace shell; no predefined steps |
| Virtual Serial Console | Terminal overlay inside workspace |

#### Student — Hardware Upload

| Screen | Notes |
|--------|-------|
| Hardware Upload Flow | Connect → Compile → Upload → Serial Monitor (4 steps, progress indicator) |
| Upload Error Screen | Error message, retry CTA, teacher alert status |

#### Student — Edibot

| Screen | Notes |
|--------|-------|
| Edibot Hint Widget | Floating widget inside project workspace; hint text bubble; XP cost badge |
| Edibot Contextual Chat | Slide-out panel; conversation-style; per-step contextual hints |

#### Student — Gamification

| Screen | Notes |
|--------|-------|
| Leaderboard | Class rank table; XP column; domain filter; my rank highlighted |
| Badge Collection | Grid of earned + locked badges; progress rings on in-progress badges |
| XP History | Timeline of XP events (award, deduction, milestone) |
| Certificate View | Generated certificate preview; download button |

#### Student — My Own Space

| Screen | Notes |
|--------|-------|
| Portfolio Home | Completed projects grid; XP timeline; earned badges; certificates |
| Completed Project Detail | Steps completed, code snapshot, arena recording, score |
| Published to Forum | Projects submitted for moderation |

#### Student — Collaboration Forum

| Screen | Notes |
|--------|-------|
| Forum Browse | Topic/domain filter; post cards (title, author, likes, comments, pending badge) |
| Post Detail | Full post; comment thread; like button |
| New Post | Title + content + media upload; domain tag selector |
| Pending Approval State | "Your post is awaiting teacher approval" placeholder |

#### Student — Events

| Screen | Notes |
|--------|-------|
| Events List | Upcoming events cards (date, type, school/platform scope) |
| Event Detail | Description, registration CTA, countdown timer |

---

#### Teacher — Dashboard

| Screen | Notes |
|--------|-------|
| Class Overview | Student table: name, XP, last active, project, Edibot hint-usage flag |
| Student Detail | Individual student's progress, hints used, projects, interventions |
| Edibot Alerts | List of students flagged for repeated errors / hint overuse |

#### Teacher — Assignments

| Screen | Notes |
|--------|-------|
| Assignment Creation | Pick project + due date + rubric; assign to class (one-click) |
| Assignment List | All assignments: status (submitted / pending / graded), filter by class |
| Submission Review | Student's submission + code + blocks snapshot; grade + feedback form |

#### Teacher — Course Planet

| Screen | Notes |
|--------|-------|
| Teacher Course View | Same as student view; plus "Add to Assignment" action |
| Live Class Scheduling | Date/time picker; Zoom/Meet link; publish to class |

#### Teacher — Collaboration Forum (Moderation)

| Screen | Notes |
|--------|-------|
| Moderation Queue | Pending posts; approve / reject with optional note |

#### Teacher — Analytics

| Screen | Notes |
|--------|-------|
| Teacher Analytics | Hint usage frequency chart; XP distribution; stuck students; completion rate |

---

#### Admin — Portal

| Screen | Notes |
|--------|-------|
| Admin Home | School-wide summary: active users, projects completed, top domains |
| Bulk User Import | CSV upload; header validation; error row preview; commit |
| Class Code Generation | Generate codes per class; copy / email distribution |
| User Management | List of teachers + students; activate / deactivate; role assignment |
| Grade-Level Permissions | Toggle content access by grade |
| Support Ticket | Create ticket form; view open tickets |
| Device Diagnostics | Connected kit status; remote reboot action (FR48) |

---

#### Super Admin — Portal

| Screen | Notes |
|--------|-------|
| Global Dashboard | All schools; total active users; platform uptime; revenue summary |
| Tenant Management | Create / edit / suspend school tenants; set plan tier + seat limits |
| Content Management | Publish projects to all tenants or selected subset |
| Subscription & Billing | Plan status; billing email; upgrade / downgrade |
| Audit Log Viewer | In-platform CloudTrail viewer; filter by tenant, date, action |

---

#### Parent App — Mobile (Additional Screens)

| Screen | Notes |
|--------|-------|
| Parent Home | Child summary card: XP, active streak, recent badge; graph (weekly XP trend) |
| Project Detail | What child built; score; domain |
| Teacher Message Thread | Read messages; simple text reply |
| Upcoming Schedule | Live class dates; tap to add to phone calendar |
| Leaderboard (read-only) | Child's rank in class |
| Badge Detail | Badge name, earned date, how it was earned |

---

## 4. Key UI Patterns

| Pattern | Rule |
|---------|------|
| **Blob backgrounds** | Decorative organic shapes in corners (light blue/purple); implement as CSS `border-radius` blobs or inline SVG — not images |
| **Pill CTAs** | All primary buttons: full-width, large border-radius (`--radius-pill`), orange; white bold text |
| **Step progress** | Horizontal pill indicator at top of multi-step flows; filled = done/current, grey = remaining |
| **3D illustrations** | Domain-themed 3D characters per Edi-Quest question; static `.webp` per domain |
| **Inline validation** | Errors appear immediately below the field on blur — red border + red text; never toast/banner for field errors |
| **Edibot widget** | Floating button in project workspace (bottom-right); click expands hint panel; XP cost shown before confirming |
| **Cascade dropdowns** | State → District is a dependent cascade; District options filter based on State selection |
| **OTP timer** | 15-minute countdown in green/teal; digits turn red on failure |
| **Skeleton screens** | All data-loading states use skeleton, never spinner |
| **No empty states** | Every empty state must have an Edibot illustration + actionable message |
| **Toast stacking** | Max 3 toasts; auto-dismiss 4s; newest on top |
| **XP deduction visibility** | When student requests Edibot hint, show XP cost clearly before confirming — never silent deduction |

---

## 5. Responsive & Platform Matrix

| Surface | Platform | Framework | Notes |
|---------|----------|-----------|-------|
| Student portal | Web (desktop + tablet) | Next.js 14 + TailwindCSS | Min width 768px; tablet layout at 1024px |
| Teacher portal | Web (desktop) | Next.js 14 + TailwindCSS | Min width 1024px |
| Admin portal | Web (desktop) | Next.js 14 + TailwindCSS | Min width 1280px (data-heavy tables) |
| Parent app | Android mobile | React Native + Expo | Min API 26; tested on 360px–414px widths |
| 3D workspace (DIY Lab) | Web (desktop only) | Three.js canvas | Not supported on mobile browser; show "open on desktop" message on mobile |

---

## 6. Accessibility Targets

- **Standard:** WCAG 2.1 Level AA
- **Color contrast:** Minimum 4.5:1 for body text; 3:1 for large text and UI components
- **Focus indicators:** Visible keyboard focus ring on all interactive elements (2px `--color-brand-blue`)
- **Screen reader:** All images have `alt`; all icons have `aria-label`; form fields have `<label>` associations
- **Large text mode:** Parent app must support Android large font scale without layout breaking
- **Reduced motion:** Respect `prefers-reduced-motion`; disable Lottie animations, use instant transitions
- **Fixes sprint:** W21–W23 (Sprint 5) — WCAG audit + remediation before UAT

---

## 7. Design Handover Protocol

| Deliverable | Format | From | To | When |
|-------------|--------|------|-----|------|
| Design tokens (colors, type, spacing) | CSS/JSON | UX | FE1, FE2, MOB | W2 |
| Component set (buttons, inputs, cards, modals) | Figma component + Storybook spec | UX | FE1 | W2–W3 |
| Screen designs (per sprint scope) | Figma frames | UX | FE1, FE2 | Start of each sprint week |
| 3D component reference art (GLTF references) | Blender/Spline renders | UX | FE1 | W11–W14 |
| Wiring diagram visuals (all grades) | SVG/PNG | UX | FE1 | W12–W15, W17 |
| Domain arena concept art | PNG/HDR | UX | FE1 | W12–W13, W19 |
| Lottie animation files (Edibot expressions) | `.json` | UX | FE1, MOB | W5 |
| Final asset freeze + Zeplin export | Zeplin / Figma inspect | UX | All FE | W20, W24 |

---

## 8. DIY Lab — Assembly Workspace (Non-Programmable Kit)

> **Approved:** May 16, 2026 (AP-POC). Reference: `docs/AP-POC/diy-lab-assembly-changelog.html`

### Phase 1 — Drag & Drop Assembly

**Layout (two-column):**
- **Left panel (30%):** Component Tray — draggable component cards, each showing icon, `layman_label`, and one-line `description`
- **Right panel (70%):** Circuit Board — SVG/div layout with labeled drop zones; drop zones highlight on hover when a draggable is over them
- **Top bar:** XP Counter (animated), project title, progress indicator (X of N components placed)
- **Bottom-right corner:** Edibot mascot reacting to events

**Interaction states:**

| State | Visual | Sound | Edibot |
|-------|--------|-------|--------|
| Drag start | Component lifts with shadow | — | — |
| Hover correct slot | Slot glows green | — | — |
| Hover wrong slot | Slot glows red | — | — |
| Drop correct | Green flash + `+25 XP` float-up animation | `correct-drop.mp3` | Happy reaction |
| Drop wrong | Red shake animation on slot + `−10 XP` toast | `wrong-drop.mp3` | Warning reaction |
| All complete | Confetti burst (canvas-confetti, brand colors) | `complete-fanfare.mp3` | Celebrate reaction |

**XP Counter:** Lives in top bar. Animates +/− on every drop event. Shows current session XP in gold (`--color-xp-gold`).

**Completion screen (overlay):**
- XP earned summary card
- "Perfect Assembly! +50 XP bonus" shown if zero mistakes
- CTA button: "🖐 Inspect Your Kit in 3D" → transitions to Phase 2

### Phase 2 — 3D Kit Viewer (Hold in Hand)

**Layout:** Full-panel Three.js canvas replacing the circuit board. Component tray collapses.

**Controls:**
- Click + drag → rotate on all axes (OrbitControls)
- Scroll wheel → zoom in/out
- Double-click component → show tooltip with name + description
- Mute toggle (🔊/🔇) in top-right corner

**Visual style:**
- Dark theme: `#0f1117` background, soft ambient + point lighting
- Reflective PCB surface material
- Components glow/pulse on hover (emissive material override)
- Bottom CTA: "▶ Run Simulation" button (orange, full-width)

**Simulation (triggered by "Run Simulation"):**
- IR beam ray shoots across scene
- Animated "intruder" object crosses the beam
- LED pulses red rapidly
- Buzzer emits animated sound-wave rings
- `alarm-buzzer.mp3` plays
- Student can still rotate model while simulation runs
- "⏹ Stop" button appears; stops animation and sound

**Kit type gating — which tabs are shown:**

| Kit Type | Assembly | 3D Viewer | Block IDE | Code | Hardware Upload |
|----------|----------|-----------|-----------|------|-----------------|
| Non-Programmable | ✅ | ✅ | ❌ | ❌ | ❌ |
| Programmable | ✅ | ✅ | ✅ | ❌ | ✅ |
| Arduino | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 9. Open Design Items (Not Yet Designed)

As of Sprint 1, the following screens exist in the FSD/PRD but do not have Figma designs yet. These are the UX delivery backlog for Sprints 2–5.

- All web screens listed in Section 3.2
- Parent app screens beyond the 31 Auth/Edi-Quest screens
- Domain arena environment art (Agriverse, Cityverse, Astroverse, Healthverse, Warverse)
- 3D component model references (all sensors, actuators, controllers)
- Wiring diagrams for all 125 projects (Gr. 6–12)
- ML Studio training progress UI
- Coding Arena (Monaco editor, challenge, leaderboard)
- Events module screens
- Career Hub screens (post-MVP — not in scope for Oct 31)
