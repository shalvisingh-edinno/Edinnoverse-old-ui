> **AI Agent Rules (apply before reading this file)**
> 1. **Human in the loop** — State your understanding, confirm before starting, checkpoint after every step, never apply changes without explicit approval.
> 2. **Reflect before responding** — Re-read relevant spec files, check consistency, flag assumptions and new decisions. Full rules: `specs/AGENT-RULES.md`

---

# Tech Stack

Edinnoverse is a cloud-hosted, multi-tenant SaaS platform. This document is the authoritative reference for all technology choices. No library, framework, or service should be introduced that contradicts or extends this spec without updating it first.

---

## Frontend — Web (React / Next.js)

| Layer | Choice | Version | Rationale |
|-------|--------|---------|-----------|
| **Framework** | Next.js (App Router) | 14.x | SSR for SEO (landing/catalog pages), CSR for IDE and simulation; hybrid rendering |
| **UI Library** | React | 18.x | Component model; concurrent features for real-time updates |
| **Styling** | TailwindCSS | 3.x | Utility-first; consistent with design tokens; already in use |
| **Component Library** | shadcn/ui | latest | Pre-built accessible components on top of Radix UI + Tailwind |
| **State Management** | Zustand + TanStack Query (React Query) | latest | Zustand for global client state; React Query for server cache + background sync |
| **3D / Simulation** | Three.js + @react-three/fiber + @react-three/drei | latest | 3D robot arenas, assembled board + component views (all sides), GLTF/GLB model loading via `useGLTF`, LED post-processing (bloom/glow), OrbitControls for 360° inspection (hold-in-hand kit view). GLTF models sourced from Sketchfab CC0/CC-BY; local dev at `public/models/components/{slug}/model.glb` and `public/models/kits/{projectId}/assembled.glb`; production served from S3 + CloudFront at `assets/models/components/{slug}/model.glb`. |
| **Physics Engine** | Rapier.js (WASM) via @react-three/rapier | latest | Rigid body dynamics for 3D robot/vehicle/drone simulations; joints, collision, wheel dynamics |
| **Drag & Drop (Assembly)** | @dnd-kit/core | latest | Drag-and-drop component assembly in DIY Lab — students drag electronic components from tray onto circuit board slots; accessible, touch-friendly |
| **Audio Feedback** | use-sound | latest | Audio feedback for DIY Lab assembly interactions: correct-drop, wrong-drop, alarm-buzzer, completion fanfare. MP3 assets stored in `public/sounds/`. |
| **Confetti / Celebration** | canvas-confetti | latest | XP celebration burst on assembly completion and project milestones; triggered client-side only |
| **2D Simulation** | Canvas 2D (native browser API) | — | 2D top-down robot arenas (Line Follower, Maze Solver, Obstacle Avoidance); Physics lab sims (Pendulum, F=ma, Ohm's Law, Capacitor Charge); use Canvas 2D — NOT Three.js — for these sim types |
| **Data Viz / Network graphs** | D3.js | latest | IoT network graph visualisations (Sensor Network, Smart City Digital Twin), simulated MQTT topology diagrams |
| **Block IDE** | Blockly (Google) | latest stable | Scratch-style block editor; generates Arduino C++ and Python via custom generators |
| **ML in Browser** | TensorFlow.js + ONNX Runtime Web | latest | In-browser training for simple models (Teachable Machine style) |
| **Animation** | Framer Motion | latest | UI transitions, Edibot animations, XP celebration effects |
| **Icons** | Lucide React | latest | Consistent outline icon set |
| **Charts** | Recharts | latest | Student progress dashboards, XP graphs, sensor data plots |
| **Real-time (client)** | Socket.IO client | 4.x | Serial console streaming, live collaboration, real-time notifications |
| **HTTP client** | Axios + TanStack Query | latest | All API calls; React Query wraps Axios for caching |
| **Auth (client)** | AWS Amplify (Cognito SDK) | latest | Token management, refresh logic, Cognito Hosted UI integration |

### Frontend Application Routes (Next.js App Router)

```
/                        → Marketing landing page (SSR)
/login                   → Auth (Cognito)
/register                → Student / Teacher registration (2-step flow)
/dashboard               → Role-based home dashboard
/edi-quest               → Interest Finder onboarding flow
/course-planet           → Course Planet module/lesson browser
/course-planet/:moduleId → Lesson viewer (video, PDF, quiz)
/diy-lab                 → DIY Virtual Lab project catalog
/diy-lab/:projectId      → Project workspace (Simulate / Blocks / Circuit / Code / ML tabs)
/collaborations          → Collaboration Forum
/my-space                → My Own Space portfolio
/events                  → Events listing
/leaderboard             → School/class leaderboard
/teacher                 → Teacher dashboard (assignments, progress, grading)
/admin                   → School Admin portal (user management, analytics)
/parent                  → Parent portal (child progress overview)
/super-admin             → Platform Admin portal (all schools, billing)
```

---

## Frontend — Mobile (React Native / Expo)

> **Scope (Phase 1 — MVP):** Student + Teacher **lite** Android app. Parent app is post-MVP (Phase 2).
> **Student lite:** XP/streak/badges, project progress tracker, Course Planet lesson viewer, leaderboard, push notifications, certificate view + share.
> **Teacher lite:** Class progress overview, assignment submission list, grade on mobile, push notifications for student activity.
> **Not in mobile MVP:** DIY Lab 3D simulation, Block IDE, Hardware upload, ML Studio — these remain web-only (require Web Serial API / WebGL / WASM).

| Layer | Choice | Rationale |
|-------|--------|-----------|
| **Framework** | React Native + Expo (EAS) | Cross-platform base; Expo handles builds and OTA updates |
| **Navigation** | React Navigation v6 | Standard RN navigation; bottom tabs + stack |
| **State** | Zustand + TanStack Query | Same pattern as web for consistency |
| **Push Notifications** | Firebase Cloud Messaging (FCM) | Android push; badge earned, XP milestone, teacher message, assignment due |
| **Charts** | Victory Native / react-native-svg | Student XP bar, streak ring, class completion chart |
| **Auth** | AWS Amplify (Cognito) | Same Cognito user pool as web — shared JWT |
| **Deep Linking** | Expo Linking + React Navigation | `edinno://project/:id`, `edinno://leaderboard` deep links |

---

## Backend — Microservices

All services run on **AWS ECS Fargate** (serverless containers). Services communicate via **AWS API Gateway** internally.

| Service | Language / Framework | Responsibility |
|---------|---------------------|---------------|
| **Auth Service** | AWS Cognito + Lambda | User registration, login, OTP (email), JWT issuance, token refresh, RBAC claims |
| **User Service** | NestJS (TypeScript) | CRUD for users, roles, preferences, parent-student links |
| **School Service** | NestJS (TypeScript) | School onboarding, class management, class codes, bulk user import |
| **Project Service** | NestJS (TypeScript) | Project catalog CRUD, metadata, component BOM, project steps, validations |
| **Progress Service** | NestJS (TypeScript) | XP engine, badge triggers, leaderboard updates, assignment submissions, grading |
| **IDE Service** | Node.js (Express) | Scratch→C++/Python code generation, arduino-cli compile proxy, Web Serial bridge |
| **Simulation Service** | Node.js (Express) | simulation_config generation per project, state management |
| **ML Pipeline Service** | Python FastAPI | Model training trigger (SageMaker), model conversion (TFLite/ONNX/C header), export |
| **Notification Service** | NestJS (TypeScript) | Email (AWS SES), push (FCM), in-app notifications, webhooks |
| **Asset Service** | Node.js (Express) | S3 presigned URL generation, file uploads (models, wiring diagrams, 3D assets) |
| **Analytics Service** | Python FastAPI | Usage metrics, teacher reports, LMS analytics, BI data |

### API Protocol

| Protocol | Used For |
|----------|---------|
| **REST** | All standard CRUD operations, auth, project catalog |
| **GraphQL (Apollo)** | Complex dashboard queries (multi-join student progress, teacher analytics) |
| **WebSocket (Socket.IO)** | Serial console streaming, live class updates, real-time collaboration |

---

## Database & Storage

| Database | Use Case | Why |
|----------|---------|-----|
| **PostgreSQL (AWS RDS Multi-AZ)** | All primary relational data — users, schools, classes, projects, progress, assignments | ACID, JSONB columns, row-level security for multi-tenancy |
| **DynamoDB** | Real-time autosave (block editor state), serial console logs, simulation checkpoints, device telemetry | Sub-millisecond key-value reads, auto-scaling |
| **Redis (AWS ElastiCache)** | Session caching, leaderboard sorted sets, pub/sub for notifications | In-memory speed; sorted sets for leaderboard ranking |
| **S3** | ML models, project assets, 3D GLTF models, student uploads, firmware blobs, wiring diagram SVGs | Unlimited object storage; presigned URLs for secure access |
| **OpenSearch** | Project catalog full-text search, log analytics | Faceted filtering by grade/domain/difficulty |

### ORM / Query Strategy

- **Prisma** — PostgreSQL ORM for all NestJS services (type-safe queries, migrations)
- **DynamoDB SDK** — Direct AWS SDK calls (no ORM)
- **Redis SDK** — `ioredis` client

---

## ML / AI Infrastructure

| Component | Technology | Use Case |
|-----------|-----------|---------|
| **In-browser training** | TensorFlow.js | Simple models (< 1000 samples); Teachable Machine style |
| **Server-side training** | AWS SageMaker (ml.g4dn.xlarge GPU) | CNN, LSTM, scikit-learn, PyTorch models |
| **Edge ML** | Edge Impulse API integration | Embedded ML for Arduino Nano 33 BLE Sense |
| **Model conversion** | Python (TF Lite Converter, ONNX Runtime, xxd) | Converts .h5/.pb/.pt → .tflite / .onnx / .cc / Arduino .h header |
| **Model storage** | S3 (`models/{student_id}/{project_id}/{version}/`) | tflite, .h header, metadata.json, training_log.json |

---

## Hardware Integration

| Component | Technology |
|-----------|-----------|
| **Local Companion Agent** | Electron app or Node.js local service on student machine |
| **Arduino/ESP32 upload** | `arduino-cli` (compile + flash) |
| **Serial communication** | Web Serial API (browser) + Socket.IO streaming to platform |
| **Raspberry Pi deployment** | SSH / SCP from platform; Python TFLite runtime |
| **IoT device management** | AWS IoT Core + Greengrass (fleet OTA updates) |
| **Hardware targets** | Arduino UNO, Arduino Nano 33 BLE Sense, ESP32, Raspberry Pi 3/4 |

---

## AWS Infrastructure

| Service | Purpose |
|---------|---------|
| **ECS Fargate** | Runs all backend microservice containers (serverless, auto-scaling) |
| **API Gateway (REST + WebSocket)** | Single entry point for all client requests |
| **CloudFront + WAF** | CDN for static assets + frontend; WAF for DDoS / injection protection |
| **Cognito** | User Pool (auth) + Identity Pool (federated access to AWS resources) |
| **RDS PostgreSQL (Multi-AZ)** | Primary relational database |
| **ElastiCache Redis** | Caching + leaderboard |
| **DynamoDB** | Real-time and high-throughput key-value data |
| **S3** | All object storage (assets, models, uploads) |
| **SageMaker** | ML model training jobs |
| **Lambda** | Leaderboard recalc, certificate PDF generation, report generation, scheduled jobs |
| **EventBridge** | Scheduled triggers (cron jobs for leaderboard, cleanup, reports) |
| **SES** | Transactional email (OTP, notifications, certificates) |
| **SNS + FCM** | Mobile push notifications via Firebase Cloud Messaging |
| **IoT Core + Greengrass** | Device management for physical hardware kits |
| **ECR** | Docker container registry for all microservices |
| **CloudWatch + X-Ray** | Logging, distributed tracing, performance monitoring |
| **CloudTrail + GuardDuty** | Security audit logging + threat detection |
| **App Mesh** | Internal service mesh between microservices |
| **CDK (TypeScript)** | Infrastructure as Code for all AWS provisioning |

**AWS Region:** `ap-south-1` (Mumbai) — primary region for all services.

---

## Auth & Security

| Concern | Approach |
|---------|---------|
| **Authentication** | AWS Cognito User Pool; email + OTP (4-digit, 15-min expiry) on registration |
| **JWT claims** | `tenant_id`, `role`, `school_id`, `user_id` embedded in every token |
| **RBAC enforcement** | NestJS guards on every endpoint; role checked against JWT claims |
| **Multi-tenancy isolation** | PostgreSQL row-level security (RLS) policies; every query scoped to `tenant_id` |
| **Encryption** | AES-256 at rest; TLS 1.2+ in transit |
| **Student data** | GDPR-compliant; age-appropriate design (K-12); no direct advertising; data minimization |
| **Forum content moderation** | All student-generated content requires teacher/admin approval before publication |

---

## CI/CD & Tooling

| Tool | Purpose |
|------|---------|
| **GitHub Actions** | CI/CD pipeline: test → build → push to ECR → deploy to ECS |
| **Playwright** | End-to-end browser testing |
| **Jest / Vitest** | Unit and integration tests for services |
| **Postman / Newman** | API contract testing |
| **Artillery** | Load/performance testing (target: 40–50 concurrent per school) |
| **ESLint + Prettier** | Code style enforcement (TypeScript strict mode across all FE/BE services) |
| **Storybook** | Component documentation and visual testing for the design system |
| **Docker** | All microservices containerised; local dev via Docker Compose |

---

## What We Are NOT Using

- **No server-side rendering for the DIY Lab / Simulation** — these are fully client-side CSR React pages (cannot SSR Three.js or Blockly)
- **No ORM for DynamoDB** — direct AWS SDK calls only
- **No monolithic backend** — all backend logic in discrete microservices
- **No React Native for students (MVP)** — student experience is web-only (PC); mobile web is post-MVP
- **No self-hosted infrastructure** — all on AWS; no on-premise or bare-metal
- **No GraphQL for simple CRUD** — REST for standard operations; GraphQL only for complex dashboard queries
