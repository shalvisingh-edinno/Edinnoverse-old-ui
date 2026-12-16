> **AI Agent Rules (apply before reading this file)**
> 1. **Human in the loop** — State your understanding, confirm before starting, checkpoint after every step, never apply changes without explicit approval.
> 2. **Reflect before responding** — Re-read relevant spec files, check consistency, flag assumptions and new decisions. Full rules: `specs/AGENT-RULES.md`

---

# Roadmap

**Source:** `docs/Edinnoverse — Project Plan 2026 (Apr 20 – Oct 31).html`
**Timeline:** Apr 20, 2026 → Oct 31, 2026 · 28 weeks · 6 sprints
**Go-Live:** Oct 31, 2026

---

## Team

| Role | Count | Primary Responsibility |
|------|-------|----------------------|
| **PM** | 1 | Sprint planning, risk, stakeholder comms, go-live readiness |
| **BA** | 1 | Requirements, user stories, acceptance criteria, content specs |
| **UX** | 1 | Figma designs, 3D component concept art, Edibot character, wiring diagrams, Lottie animations |
| **FE1** | 1 | Student-facing UI: DIY Lab, Block IDE, 3D Simulation, ML Studio, Edi-Quest |
| **FE2** | 1 | Teacher Dashboard, Admin Portal, Parent Portal, Course Planet, Auth, Leaderboard |
| **BE** | 1 | All microservices (Auth, User, School, Project, Progress, IDE, Simulation, ML Pipeline, Notification, Analytics), DB schema, business logic |
| **DevOps** | 1 | AWS infra (CDK), CI/CD (GitHub Actions → ECR → ECS), RDS/Redis/DynamoDB provisioning, CloudWatch, WAF, security hardening, DR |
| **QA** | 1 | Test plans, functional/integration/performance/security testing |
| **MOB** | 1 | Android parent app (React Native + Expo), Play Store |

All team members use **Windsurf AI**.

---

## Sprint Overview

| Sprint | Dates | Duration | Theme |
|--------|-------|----------|-------|
| **Sprint 1** | Apr 20 – May 23 | 5 weeks | Foundation — Architecture, Auth, Design System, DB Schema |
| **Sprint 2** | May 24 – Jun 27 | 5 weeks | Core Platform — Edi-Quest, Interest Map, Course Planet, Dashboards |
| **Sprint 3** | Jun 28 – Aug 1 | 5 weeks | DIY Virtual Lab — Block IDE, 3D Simulation, Hardware Upload Pipeline |
| **Sprint 4** | Aug 2 – Sep 5 | 5 weeks | ML Studio, Advanced Arenas, Coding Arena, Gr. 9–12 Projects |
| **Sprint 5** | Sep 6 – Oct 3 | 4 weeks | Performance, Polish, Mobile App, UAT with Pilot Schools |
| **Sprint 6** | Oct 4 – Oct 31 | 4 weeks | Go-Live — Production Deploy, School Onboarding, Launch |

---

## Sprint 1 — Foundation
**Apr 20 – May 23, 2026 · 5 Weeks**
**Goal:** Establish all foundations — cloud infra, DB schema, auth system, design system, CI/CD pipelines, and detailed requirements. No feature is built without a solid base.

---

### W1 · Apr 20–26
| Role | Tasks |
|------|-------|
| **PM** | Kickoff & team onboarding; Setup Jira/Confluence workspace; Define sprint cadence & DoD; Risk register v1 |
| **BA** | Review all docs (PRD, FSD, Architecture); Map FR1–FR49 to epics; Define 7 domain × 7 grade content matrix; Personas finalized (5 roles) |
| **UX** | Figma workspace setup + team library; Review PRD + FSD for all UI surfaces; Define design system tokens (colors, type, spacing, radius); Sketch info architecture map (all 7 sections); Edibot initial concept sketches |
| **FE1** | Setup Next.js 14 App Router project; Configure TailwindCSS + shadcn/ui; Windsurf AI workspace setup; Design token system |
| **FE2** | Setup Next.js 14 project (shared monorepo); Configure ESLint, Prettier, TypeScript strict; Windsurf AI setup & team conventions; Component library scaffold |
| **BE** | Review architecture doc; Define microservices boundaries (Auth, User, School, Project, Progress, IDE, ML, Notification); Plan DB schema v1 |
| **DevOps** | AWS account setup (ap-south-1); VPC + subnets (public/private/data); ECR repositories created; CDK project initialized |
| **QA** | Review PRD + FSD for testability; Setup Playwright project; Define test strategy document; Identify acceptance criteria gaps |
| **MOB** | Setup React Native + Expo project; Configure Android emulator; Windsurf AI setup; Define parent app wireframes |

### W2 · Apr 27–May 3
| Role | Tasks |
|------|-------|
| **PM** | Stakeholder review of architecture; Approve tech stack decisions; Sprint 1 backlog grooming |
| **BA** | User stories for Auth module (FR6–FR9); User stories for Interest Map (FR1–FR5); Acceptance criteria for login flows; Wireframe review with FE1/FE2 |
| **UX** | Design system v1 in Figma: component set (buttons, inputs, cards, badges, modals); Dark + light theme tokens exported to CSS/JSON; Login / Register / Forgot Password screen designs; **→ Deliver design tokens to FE1 & FE2** |
| **FE1** | Build design system: Button, Input, Card, Badge, Modal components; Dark + light theme tokens; Framer Motion animation library setup |
| **FE2** | Build layout system: AppShell, Sidebar, TopNav, Breadcrumb; Role-based route guards scaffold; Responsive grid system |
| **BE** | Design full DB schema (multi-tenant); Prisma ORM setup + migrations |
| **DevOps** | PostgreSQL RDS Multi-AZ provisioned; Redis ElastiCache cluster provisioned; Secrets Manager setup for DB credentials |
| **QA** | Write test plan for Auth module; Setup Postman collections; Define QA environments (dev/staging) |
| **MOB** | App shell: bottom nav, screens scaffold; Auth screen (Login/OTP); Mobile design system (colors, typography) |

### W3 · May 4–10 · 🏁 Auth Service Live (Dev)
| Role | Tasks |
|------|-------|
| **PM** | Review DB schema sign-off; Infra cost approval; Weekly status report |
| **BA** | User stories for DIY Lab (FR13–FR22); User stories for Course Planet (FR10–FR12); Content data model for projects; Edi-Quest flow detailed |
| **UX** | Edi-Quest onboarding flow screens (all 6 scenarios) in Figma; Interest Map radar/sector chart visual; Student dashboard wireframes (XP bar, streak, project cards); **→ Deliver Edi-Quest screens to FE1** |
| **FE1** | Lucide icons integration; Toast/notification system; Loading states, skeleton screens; Error boundary components |
| **FE2** | Auth pages: Login, Register, Forgot Password; Cognito SDK integration (Amplify); JWT token management (refresh logic) |
| **BE** | Auth Service (NestJS): register, login, refresh, roles; JWT with `tenant_id`, `role`, `school_id` claims; RBAC middleware |
| **DevOps** | AWS Cognito User Pool + Identity Pool setup; Cognito hosted UI config; IAM roles for ECS task execution |
| **QA** | Auth test cases (positive + negative); OWASP basic security check on auth endpoints; Test Cognito token validation |
| **MOB** | Integrate Cognito auth in mobile app; Token storage (secure keychain); Parent role login flow |

### W4 · May 11–17
| Role | Tasks |
|------|-------|
| **PM** | Sprint 2 planning prep; Vendor/library approvals; Update risk register |
| **BA** | User stories for XP/Gamification (FR32–FR37); User stories for Dashboards (FR42–FR45); Hardware kit integration stories (FR46–FR49) |
| **UX** | Teacher dashboard Figma screens (class overview, analytics, assignments); Admin portal wireframes (bulk import, class codes, permissions); XP badge + leaderboard visual design; **→ Deliver teacher/admin screens to FE2** |
| **FE1** | Recharts integration + chart components; XP bar, badge, leaderboard UI atoms; Storybook setup for component docs |
| **FE2** | Role-based dashboard shell (student/teacher/admin/parent); Protected route scaffolding complete; API client (React Query + Axios) |
| **BE** | User Service (NestJS): CRUD, roles, preferences; School Service (NestJS): onboarding, classes, teachers; Multi-tenant RLS policies on PostgreSQL |
| **DevOps** | ECR image push automation; ECS task definition updates for new services; Secrets Manager rotation policy |
| **QA** | User Service API tests; Multi-tenant isolation tests; Role-based access regression suite |
| **MOB** | Home screen with interest sectors; Navigation structure finalized; Push notification setup (FCM) |

### W5 · May 18–23 · 🏁 Sprint 1 Demo · Staging Live · CI/CD Active
| Role | Tasks |
|------|-------|
| **PM** | Sprint 1 retrospective; Sprint 2 kickoff; Stakeholder demo prep |
| **BA** | All Sprint 2 user stories ready in Jira; Content spec for Edi-Quest scenarios; Finalize acceptance criteria for 40 stories |
| **UX** | Edibot final character design + expressions (happy, hint, warning, celebrate) as SVG/Lottie; Parent portal Figma screens; **→ Deliver Edibot mascot assets to FE1**; Mobile app screens v1 (home, XP, badges) → MOB |
| **FE1** | Design system v1 complete + documented; Component library published internally; Homepage / landing page scaffold |
| **FE2** | Complete auth flows (login/register); Role-based redirects working; Basic dashboard frames for all 4 roles |
| **BE** | Auth + User + School service APIs finalized; Support staging smoke tests |
| **DevOps** | CI/CD pipeline (GitHub Actions → ECR → ECS); Staging environment live; API Gateway setup (REST + WebSocket) |
| **QA** | Sprint 1 test report; Staging smoke tests pass; Setup Jest unit test framework |
| **MOB** | Mobile auth flow complete & tested; Expo EAS build pipeline configured; Android APK build working |

---

## Sprint 2 — Core Platform
**May 24 – Jun 27, 2026 · 5 Weeks**
**Goal:** Build full student onboarding (Edi-Quest / Interest Map), Course Planet curriculum delivery, all role-based dashboards, and the XP/gamification engine.

---

### W6 · May 24–30
| Role | Tasks |
|------|-------|
| **PM** | Sprint 2 kickoff meeting; Prioritize Edi-Quest & Course Planet; Dependency mapping |
| **BA** | Finalize Edi-Quest scenario content (6 scenarios); Define 7 interest sectors + tags; Interest Map algorithm spec |
| **UX** | Course Planet module/lesson screens in Figma (video player, PDF viewer, quiz UI); Sector icon set (7 domains, SVG); Interest Map radar/sector chart visual; **→ Deliver sector icons to FE1** |
| **FE1** | Edi-Quest onboarding flow UI; Scenario-based interactive cards; Interest Map visualization (radar/sector chart) |
| **FE2** | Student dashboard: My Space, XP bar, streak counter; Assigned projects widget; Notification bell + drawer |
| **BE** | Interest Map service: behavioral scoring engine; Sector tagging schema in PostgreSQL; Edi-Quest API endpoints |
| **DevOps** | Staging env health monitoring; SSM Parameter Store for env variables; CloudWatch log groups for all services |
| **QA** | Test Edi-Quest flow (all 6 scenarios); Interest Map output validation; Student dashboard smoke tests |
| **MOB** | Parent dashboard: child progress summary; XP graph (Recharts in RN); Recent badges view |

### W7 · May 31–Jun 6
| Role | Tasks |
|------|-------|
| **PM** | Mid-sprint check-in; Course Planet content review; Zoom/Meet integration scoping |
| **BA** | Course Planet content structure (modules, lessons, quizzes); Quiz question bank spec (MCQ, fill-in); Assignment flow detailed spec |
| **UX** | Quiz engine UI screens (MCQ, timer, results) in Figma; Assignment creation + grading UI for teacher; Notification bell + drawer design; **→ Deliver quiz + assignment screens to FE1/FE2** |
| **FE1** | Course Planet: module list, lesson viewer; Video player with progress tracking; PDF/content viewer component |
| **FE2** | Teacher dashboard: class overview, student progress table; Assignment creation flow; Grade submission UI |
| **BE** | Project Service (NestJS): catalog CRUD, metadata; Progress Service: XP engine, badge triggers; Assignment + submission endpoints |
| **DevOps** | API Gateway rate limiting config; CloudWatch dashboards for service latency; ECS task CPU/memory tuning |
| **QA** | Course Planet content rendering tests; Assignment creation + submission flow tests; XP award + deduction tests |
| **MOB** | Teacher message notifications on mobile; Badge earned push notification; Child XP milestone alert |

### W8 · Jun 7–13 · 🏁 Student Onboarding (Edi-Quest) Live
| Role | Tasks |
|------|-------|
| **PM** | Zoom/Meet integration approval; Content moderation policy review; School onboarding SOP draft |
| **BA** | Collaboration Forum spec (FR38–FR41); Moderation flow: teacher approval gates; Live class scheduling spec |
| **UX** | Collaboration Forum screens (browse, post, like, moderation queue); My Own Space portfolio page design; Certificate visual design template; **→ Deliver forum + portfolio screens to FE1** |
| **FE1** | Quiz engine: MCQ, timer, results, XP award; Edibot hint widget scaffold; My Own Space portfolio page |
| **FE2** | Admin portal: school config, user import (bulk CSV); Class code generation + management; Grade-level permissions UI |
| **BE** | Notification Service: email (SES), push (FCM), in-app; School Service: bulk user import API; Live class scheduling (Zoom webhook integration) |
| **DevOps** | SES domain verification + DKIM setup; SNS + FCM topic config; ECR image lifecycle policies |
| **QA** | Admin portal tests (bulk import, class codes); Notification delivery tests (email + push); Permission gate tests (grade-level access) |
| **MOB** | Parent portal: class schedule view; Upcoming session reminders; Offline mode: cache last progress data |

### W9 · Jun 14–20
| Role | Tasks |
|------|-------|
| **PM** | Pilot school outreach planning; Content team onboarding for projects; Compliance checklist (COPPA/GDPR) |
| **BA** | Collaboration Forum stories finalized; Events module spec; Detailed spec for certificates (FR29) |
| **UX** | Leaderboard + streak visual design (rank cards, XP progress rings); Events module screen designs; Admin portal full screen designs; **→ Deliver leaderboard + admin screens to FE2** |
| **FE1** | Collaboration Forum: browse, post, like, comment; Moderation queue UI (teacher side); Certificate generation + display (My Own Space) |
| **FE2** | Leaderboard UI: class rank, XP table, filters; Parent portal: simplified child overview; Streak display + milestone events |
| **BE** | Leaderboard service (Redis sorted sets); Certificate generation (PDF via Lambda); Analytics Service skeleton (Python FastAPI) |
| **DevOps** | Lambda function provisioning for certificate PDF; S3 bucket for certificate storage; CloudFront distribution for certificate delivery |
| **QA** | Leaderboard accuracy tests; Certificate generation tests; Collaboration Forum moderation gate tests |
| **MOB** | Leaderboard screen on mobile; Certificate view in My Own Space; Parent: collaboration forum view (read-only) |

### W10 · Jun 21–27 · 🏁 Sprint 2 Demo · Course Planet + All Dashboards Live
| Role | Tasks |
|------|-------|
| **PM** | Sprint 2 retrospective; Sprint 3 planning; Stakeholder demo — Course Planet + Dashboards |
| **BA** | Sprint 3 stories ready (DIY Lab, Block IDE, Simulation); 3D simulation content spec for Gr. 6 projects; Hardware kit integration detailed spec |
| **UX** | DIY Lab workspace UI: left panel (component library), center (3D workspace), right (code editor); 2D wiring diagram style guide + Gr.6 wiring diagram visuals (7 projects); Block IDE toolbar + toolbox visual design; **→ Deliver DIY Lab screens to FE1** |
| **FE1** | Finalize Course Planet UI; Edibot hint widget complete; XP deduction flow on hint usage |
| **FE2** | Teacher analytics: hint usage frequency, intervention flags; Device diagnostics panel scaffold; Support ticket creation (FR45) |
| **BE** | Analytics Service: usage metrics, teacher reports; Asset Service: S3 presigned URL generation |
| **DevOps** | DynamoDB table provisioning: `block_editor_state`, `serial_console_log` (on-demand capacity); S3 bucket CORS + presigned URL IAM policies |
| **QA** | Sprint 2 regression test run; Performance tests (50 concurrent users); Sprint 2 test report |
| **MOB** | Teacher message thread UI on mobile; Full parent portal v1 complete; Expo build + APK submission (internal testing) |

---

## Sprint 3 — DIY Virtual Lab
**Jun 28 – Aug 1, 2026 · 5 Weeks**
**Goal:** Build the core DIY Virtual Lab — Blockly Block IDE (Scratch→C++/Python), 3D Build Lab with drag-drop components, and the end-to-end hardware upload pipeline (Web Serial + arduino-cli).

---

### W11 · Jun 28–Jul 4
| Role | Tasks |
|------|-------|
| **PM** | Sprint 3 kickoff; 3D asset vendor sourcing (GLTF models); Hardware kit delivery coordination |
| **BA** | Block IDE feature list: all block categories (Pins, Logic, Loops, Math, Sensors, Actuators, Display, I2C, UART); Toolbox XML spec for all 7 domains |
| **UX** | 3D component reference art: Arduino UNO, sensors (LDR, PIR, DHT11, MQ135, Ultrasonic, RFID), actuators (servo, buzzer, relay) — Blender/Spline concept → GLTF references; **→ Deliver Gr. 6–7 component 3D references to FE1** |
| **FE1** | Blockly workspace integration (full toolbox); C++ code generator for all block types; Python code generator for Pi projects |
| **FE2** | Project workspace shell: tabs (Simulate · Blocks · Circuit · Code · ML); Project step navigation component; XP award animation on step completion |
| **BE** | IDE Service (Node.js): code gen, compile proxy; `/api/compile-upload` endpoint (arduino-cli); Web Serial bridge service |
| **DevOps** | Companion Agent Docker container packaging; arduino-cli ECS task provisioning; ECS service for compile proxy |
| **QA** | Block IDE test cases (all block categories); Code generation correctness tests; Compile-upload pipeline tests (real device) |
| **MOB** | Project workspace teaser on mobile (read-only); Student project list screen; Grade/domain filter UI |

### W12 · Jul 5–11
| Role | Tasks |
|------|-------|
| **PM** | 3D model library review; Content team: Gr. 6 project data entry; Hardware upload SLA definition |
| **BA** | 3D component library spec: controllers, sensors, actuators, construction parts (per Domain XLS); Arena types spec (Warverse, Agriverse, Cityverse, Astroverse, Healthverse) |
| **UX** | Agriverse & Cityverse 2D concept art (top-down + perspective); Wiring diagram visuals: Gr. 6 all domain projects (SVG/PNG); Hardware upload UI screens (connect→compile→upload flow); **→ Deliver arena concepts + wiring diagrams to FE1/BE** |
| **FE1** | Three.js + react-three/fiber 3D scene setup; Component drag-drop: LEFT panel (library) → CENTER (3D workspace); Arduino UNO 3D model + pin mapping |
| **FE2** | Circuit tab: wiring diagram interface; Component pin connection UI; Wiring diagram color coding |
| **BE** | Simulation Service: config gen, state mgmt; `simulation_config` JSONB schema for all Gr. 6 projects |
| **DevOps** | DynamoDB `simulation_state` table provisioning; ElastiCache connection pool tuning; ECS task sizing for simulation service |
| **QA** | 3D scene load performance tests (< 500ms); Drag-drop accuracy tests; Circuit wiring validation tests |
| **MOB** | Bluetooth serial connection screen; HC-05 pairing flow; Serial monitor UI (mobile) |

### W13 · Jul 12–18 · 🏁 Block IDE + Hardware Upload Pipeline Live
| Role | Tasks |
|------|-------|
| **PM** | Content team: Gr. 7–8 project data entry; Review hardware upload error scenarios; Retroactive credit policy approval |
| **BA** | ARENA ENGINE spec: sensor→stimuli mapping, arena filter logic; Predefined vs open project mode spec; Validation rules per project step |
| **UX** | Astroverse + Healthverse + Warverse 2D/3D concept art; Gr. 7–8 wiring diagram visuals (14 projects, SVG); Arena selection UI screens (recommended + explore all + sandbox); **→ Deliver Astro/Health/War arena art to FE1** |
| **FE1** | ARENA ENGINE: sensor detection → actuator mapping → arena filter → show matching arenas; Agriverse + Cityverse 3D arena environments |
| **FE2** | Hardware upload UI: connect → compile → upload → serial monitor; Upload progress indicator; Error messaging with retry (FR47) |
| **BE** | Hardware upload error handling: retry, teacher alert, retroactive credit (FR46–FR49); Device diagnostics API; Upload failure logging + teacher notification |
| **DevOps** | SQS dead-letter queue for failed uploads; CloudWatch metric alarms for upload failure rate; SQS visibility timeout tuning |
| **QA** | Hardware upload pipeline tests (success + failure scenarios); Error detection + teacher alert tests; Retroactive credit tests |
| **MOB** | Physical kit upload status feed; Upload success/failure push notification; Teacher alert on student upload failure |

### W14 · Jul 19–25
| Role | Tasks |
|------|-------|
| **PM** | Content team: Gr. 9–10 project data entry; Review simulation validation rules; Mid-project stakeholder update |
| **BA** | Spec avr8js WASM emulator integration (code execution in browser); Simulation validation: expected sequences, timing tolerance; Open project mode spec (sandbox) |
| **UX** | Gr. 9–10 wiring diagram visuals (14 projects, SVG/PNG); 3D component models: OLED, LCD, color sensor, joystick, relay — Blender/Spline → GLTF; Open project / sandbox mode UI screens; **→ Deliver Gr. 9–10 assets to FE1** |
| **FE1** | avr8js WASM AVR emulator integration; Execute compiled `.hex` in browser; GPIO → 3D scene mapping (LED on/off, servo angle); Virtual serial console |
| **FE2** | Open project / sandbox mode; Student submission flow (code snapshot + blocks snapshot); Teacher review + feedback UI |
| **BE** | Project catalog seeding: Gr. 6–8 (63 projects × 3 kit types); `project_steps` + `step_validations` data |
| **DevOps** | OpenSearch domain provisioning; project catalog index mapping + aliases; VPC endpoint for OpenSearch |
| **QA** | avr8js emulator tests (LED, servo, buzzer); GPIO simulation accuracy tests; Open project mode sandbox tests |
| **MOB** | Project progress timeline on mobile; Step completion tracking UI; XP earned animation |

### W15 · Jul 26–Aug 1 · 🏁 Sprint 3 Demo · DIY Lab + 3D Sim Live · Gr. 6–8 Projects Seeded
| Role | Tasks |
|------|-------|
| **PM** | Sprint 3 retrospective; Sprint 4 planning (ML Studio + Advanced Simulation); Pilot school selection (1 school) |
| **BA** | Sprint 4 stories ready (ML Studio, Coding Arena); ML project content spec for Gr. 8–10; Coding Arena detailed spec |
| **UX** | ML Studio UI screens: data collection, labeling, training progress, model export/deploy; Coding Arena screen designs (Monaco editor, challenge view, leaderboard); **→ Deliver ML Studio + Coding Arena screens to FE1/FE2** |
| **FE1** | 3D simulation polish: lighting, shadows, bloom effects for LEDs; @react-three/rapier physics for robot sims; Gr. 6 complete project flows end-to-end |
| **FE2** | Project catalog search (OpenSearch integration); Grade + domain filter UI; Project detail page (BOM, wiring diagram, steps) |
| **BE** | Project catalog seeding: Gr. 9–10 (60 projects) |
| **DevOps** | S3 asset pipeline for 3D models + wiring diagrams; CloudFront CDN for 3D assets; CloudFront cache policies + invalidation strategy |
| **QA** | Sprint 3 full regression; End-to-end DIY Lab flow test (Gr. 6 project); Sprint 3 test report |
| **MOB** | Mobile: project catalog browse by grade/domain; Project detail screen; Mark project as favourite |

---

## Sprint 4 — ML Studio & Advanced Features
**Aug 2 – Sep 5, 2026 · 5 Weeks**
**Goal:** Build the ML Training Studio (in-browser TF.js + SageMaker pipeline), advanced domain simulations (robot arenas, drone, IoT), Coding Arena, seed all Gr. 9–12 project content, onboard first pilot school.

---

### W16 · Aug 2–8
| Role | Tasks |
|------|-------|
| **PM** | Sprint 4 kickoff; SageMaker cost governance; ML content review with BA |
| **BA** | ML Studio UX spec: data collection, labeling, train, export, deploy; Teachable Machine-style interface spec; ML project list for Gr. 8–12 |
| **UX** | ML Studio screens finalized in Figma (webcam capture, labeling canvas, training progress charts, model export modal); Training progress animation spec (Lottie); **→ Deliver ML Studio assets to FE1** |
| **FE1** | ML Studio UI: webcam capture + image upload; Labeling interface (drag-drop classes); TensorFlow.js in-browser training (MobileNet transfer learning) |
| **FE2** | Coding Arena: code editor (Monaco/CodeMirror); Text-mode coding (Python + C++); Syntax highlighting + linting |
| **BE** | ML Pipeline Service (Python FastAPI): train, export, convert; SageMaker training job trigger |
| **DevOps** | S3 model storage bucket + lifecycle policies; SageMaker IAM execution role + VPC config; ECS task for ML pipeline service |
| **QA** | ML training pipeline tests (in-browser); Model accuracy threshold tests; Coding Arena editor tests |
| **MOB** | ML model status card; Training progress notification; Model deployed badge event |

### W17 · Aug 9–15 · 🏁 ML Studio (In-Browser) Live · Pilot School Onboarded
| Role | Tasks |
|------|-------|
| **PM** | Content team: Gr. 11–12 project data; Edge Impulse API integration approval; Pilot school onboarding (1 school, 50 students) |
| **BA** | Edge Impulse API integration spec; Model deployment flow spec (Arduino/ESP32/Pi); SageMaker job specs for CNN/LSTM projects |
| **UX** | Drone simulation concept art (altitude hold, GPS waypoint views); Robotic arm 3D concept (3-DOF, FABRIK) — Blender reference; Gr. 11–12 wiring diagrams (14 projects, SVG); **→ Deliver drone/arm concepts + Gr. 11–12 assets to FE1** |
| **FE1** | ML training progress: epoch/loss/accuracy real-time chart (WebSocket); Model export UI (.tflite, .h, .onnx); Model deploy to hardware flow |
| **FE2** | Coding Arena: run/test code in sandboxed environment; Teacher assignment view in Coding Arena; Code submission + feedback |
| **BE** | Edge Impulse API integration (Python); Model Conversion Service: `.h5→.tflite→.cc` Arduino header; WebSocket streaming for training progress |
| **DevOps** | API Gateway WebSocket route setup; Lambda for model conversion trigger; SageMaker endpoint deployment |
| **QA** | SageMaker job integration tests; Model conversion tests (.h5→.tflite→.h); WebSocket streaming tests |
| **MOB** | Coding Arena view on mobile (read progress); Code submission notification; Teacher feedback notification |

### W18 · Aug 16–22
| Role | Tasks |
|------|-------|
| **PM** | Pilot feedback collection & triage; Performance SLA review; Security audit scheduling |
| **BA** | Verse system spec: all 5 verse environments; Robot simulation spec (line follower, maze, obstacle); Drone simulation spec |
| **UX** | Robot arena 2D top-down art: maze, obstacle course, line track (PNG/SVG textures); IoT network diagram visual style (D3.js node design); **→ Deliver robot arena textures + environment assets to FE1** |
| **FE1** | Advanced 3D arenas: Agriverse (farm + greenhouse), Cityverse (traffic + smart lighting); Robot sim: line follower with physics (Rapier.js); Sensor data visualization (Recharts + simulated ADC) |
| **FE2** | Teacher: ML project assignment + grading; Admin: device diagnostics + remote reboot (FR48); School-wide analytics dashboard |
| **BE** | Remote patch + reboot API (FR48); Device telemetry ingestion service; IoT Core message routing |
| **DevOps** | AWS IoT Core setup: thing registry, device policies, X.509 certificates; DynamoDB telemetry table provisioning; IoT Core rules engine → DynamoDB pipeline |
| **QA** | Advanced simulation performance tests; Rapier.js physics accuracy tests; IoT OTA pipeline tests |
| **MOB** | Admin device diagnostics on mobile; OTA update status notification; School-wide usage summary card |

### W19 · Aug 23–29
| Role | Tasks |
|------|-------|
| **PM** | Pilot feedback review meeting; Content team: Gr. 11–12 project seeding; GDPR / COPPA compliance review |
| **BA** | Astroverse + Healthverse + Warverse spec; Drone simulation spec (altitude, attitude, GPS waypoint); Robotic arm IK spec (3-DOF) |
| **UX** | Astroverse environment textures: Mars terrain, space station (PNG/HDR for Three.js); Healthverse environment: hospital ward, emergency room; Warverse: minefield, surveillance zone concept art; **→ Deliver Astro/Health/War textures to FE1** |
| **FE1** | Astroverse arena (Mars terrain, space station); Healthverse arena (hospital ward, emergency room); Drone simulation (Three.js + Rapier rigid body): altitude hold, GPS waypoint |
| **FE2** | My Own Space v2: project portfolio, XP timeline, published works, certificates; Collaboration Forum: publish approval workflow; Events module UI |
| **BE** | Project catalog seeding: Gr. 11–12 (60 projects); Leaderboard recalc business logic (Lambda handler) |
| **DevOps** | EventBridge rule: leaderboard recalc cron schedule; SQS queues for async compile jobs; Lambda function deployment for cron jobs |
| **QA** | Verse system arena matching tests; Drone simulation physics tests; GDPR data export + deletion tests |
| **MOB** | My Own Space on mobile: portfolio, badges, certificates; Collaboration Forum browse on mobile; Events screen |

### W20 · Aug 30–Sep 5 · 🏁 Sprint 4 Demo · All 125 Projects Seeded · ML Studio + All Arenas Live
| Role | Tasks |
|------|-------|
| **PM** | Sprint 4 retrospective; Sprint 5 planning; Stakeholder demo: ML Studio + All Arenas |
| **BA** | Sprint 5 stories ready (polish, performance, multi-school); Multi-tenant school onboarding SOP; Content QA checklist for all projects |
| **UX** | All project wiring diagram visuals complete (SVG/PNG); All Verse environment art complete (5 verses); Marketing landing page designs + school onboarding visuals; **→ Design handover doc (Zeplin export + asset library) to all FE** |
| **FE1** | Warverse arena (battlefield, surveillance); Robotic arm 3D simulation (FABRIK IK solver); All Gr. 9–12 project flows tested end-to-end |
| **FE2** | Multi-tenant admin: manage multiple schools; Subscription tier management UI; Billing/license dashboard (Super Admin) |
| **BE** | Multi-tenant RLS hardening in application layer; Cognito custom claims integration in Auth Service |
| **DevOps** | Cognito: custom `tenant_id` attribute + group policies; S3 tenant-prefix bucket policies; IAM SCPs for cross-tenant isolation |
| **QA** | Sprint 4 full regression (all modules); Multi-tenant isolation penetration test; Sprint 4 test report |
| **MOB** | Mobile app v1 feature complete; Internal QA build (50 testers); Crash reporting (Sentry) setup |

---

## Sprint 5 — Performance, Polish & UAT
**Sep 6 – Oct 3, 2026 · 4 Weeks**
**Goal:** Harden performance (sub-3s page loads, 50 concurrent users/school), complete Android parent app for Play Store, onboard 3+ pilot schools, run full UAT with real students & teachers, close all P1/P2 bugs.

---

### W21 · Sep 6–12
| Role | Tasks |
|------|-------|
| **PM** | UAT school coordination (3 schools); UAT plan approval; Go-live checklist draft |
| **BA** | UAT test scenarios (student + teacher + admin); Content QA: verify all project steps, wiring diagrams, BOM; Known issue triage with QA |
| **UX** | Fix any UI/visual inconsistencies reported by pilot schools; Onboarding illustrations + empty state screens; Help center icon set + tutorial illustration style; **→ Deliver final asset corrections to FE1/FE2** |
| **FE1** | Performance: lazy load 3D assets, code splitting; 3D scene LOD (Level of Detail) for slow devices; WCAG 2.1 AA accessibility fixes |
| **FE2** | Performance: React Query cache tuning; Server-side rendering for SEO pages; Skeleton loading states on all pages |
| **BE** | API response time optimization (Redis caching layer); Query optimization (Prisma, PostgreSQL indexes) |
| **DevOps** | ECS auto-scaling policies (CPU + request-based); CloudWatch alarms + dashboards; AWS X-Ray tracing setup |
| **QA** | Artillery load test: 50 concurrent students/school; 3D simulation render time (< 500ms target); Hardware upload < 10s target test |
| **MOB** | Play Store internal track submission; App performance optimization (FlatList, memo); Accessibility: large text + contrast |

### W22 · Sep 13–19 · 🏁 UAT Started · 3 Pilot Schools Active
| Role | Tasks |
|------|-------|
| **PM** | UAT kick-off with 3 pilot schools; Daily UAT feedback collection; Bug triage sessions |
| **BA** | UAT facilitation: guide teachers/students; Feedback documentation; Gap analysis vs FR1–FR49 |
| **UX** | UX review of UAT feedback (visual issues); Rapid iteration on flagged screens in Figma; Deliver revised screens to FE same-day for P1 visual bugs |
| **FE1** | UAT bug fixes: DIY Lab, Block IDE, Simulation; Edibot contextual hints polish; Mobile-responsive layout fixes |
| **FE2** | UAT bug fixes: Dashboards, Course Planet, Admin; Bulk user import edge cases; Notification delivery reliability |
| **BE** | UAT bug fixes: API edge cases, timeouts; Retry logic for compile/upload failures; Session auto-save every 60s (FR reliability) |
| **DevOps** | UAT environment stability monitoring; ECS task health checks; DB connection pool tuning under load |
| **QA** | UAT defect logging + severity classification; P1 bug regression tests same day; UAT daily status report |
| **MOB** | Parent app tested by pilot school parents; P1 mobile bugs fixed; Play Store closed testing track |

### W23 · Sep 20–26
| Role | Tasks |
|------|-------|
| **PM** | UAT sign-off chase; Go-live infra sizing final decision; Security audit results review |
| **BA** | UAT sign-off documentation; Update user manual / help docs; Teacher onboarding guide finalized |
| **UX** | Landing page final design (marketing, school signup); Social media / launch assets (banners, screenshots); All Figma files organized + handed over to dev team archive |
| **FE1** | P1/P2 bug fixes (DIY Lab, Simulation); Progressive Web App (PWA) setup for offline; Error boundary + fallback UX for 3D fail |
| **FE2** | P1/P2 bug fixes (Dashboards, Forum); Multilingual UI scaffold (i18n framework); WCAG fixes: admin + teacher screens |
| **BE** | Application-level security fixes from OWASP ZAP findings; Input validation hardening; SQL injection + XSS remediation |
| **DevOps** | WAF rules + rate limiting on API Gateway; OWASP ZAP scan execution; CloudTrail audit log verification; VPC flow logs review |
| **QA** | Security test report (OWASP Top 10); Data isolation penetration tests; Session save/resume after disconnect tests |
| **MOB** | P1/P2 mobile fixes; Play Store open testing track; Push notification reliability tests |

### W24 · Sep 27–Oct 3 · 🏁 UAT Sign-Off · Feature Freeze · Production Infra Provisioned
| Role | Tasks |
|------|-------|
| **PM** | Sprint 5 retrospective; Sprint 6 planning (go-live readiness); UAT sign-off from all pilot schools |
| **BA** | UAT final sign-off document; Sprint 6 stories: go-live checklist items; School onboarding runbook v1 |
| **UX** | Asset freeze — all design deliverables locked; Design QA checklist verified against live staging; Post-MVP design backlog (Collaborative DIY, Career Hub) drafted |
| **FE1** | Feature freeze: DIY Lab + Simulation; Final UI polish: animations, transitions; Sentry frontend error monitoring live |
| **FE2** | Feature freeze: Dashboards + Course Planet; Help center / FAQ pages; Onboarding tooltips for new users |
| **BE** | Backend feature freeze; All microservice APIs documented; Final API contract verification |
| **DevOps** | Production environment provisioning; RDS Multi-AZ failover test; Backup + restore DR drill; Production checklist execution |
| **QA** | Full regression suite on staging; Performance benchmark report; Sprint 5 final test report |
| **MOB** | Play Store production track submission; App Store listing: screenshots, description; Play Store review waiting |

---

## Sprint 6 — Go-Live
**Oct 4 – Oct 31, 2026 · 4 Weeks**
**Goal:** Deploy to production, onboard first 5–10 schools, launch Android app on Play Store, activate monitoring/alerting, execute go-live runbook.

---

### W25 · Oct 4–10 · 🏁 Production Deployed · Android App Live on Play Store
| Role | Tasks |
|------|-------|
| **PM** | Go-live readiness checklist execution; School contracts + data processing agreements signed; Support team training |
| **BA** | School admin training sessions (3 schools); Teacher onboarding walkthrough; Help docs published on platform |
| **UX** | Production visual QA on live environment; Fix any final asset loading issues (CDN); Launch banner + announcement graphic |
| **FE1** | Production deployment: student-facing app (Next.js → CloudFront); Smoke test all student flows on prod; Sentry error monitoring active |
| **FE2** | Production deployment: teacher/admin portals; Smoke test all teacher/admin flows; Production CloudWatch dashboards live |
| **BE** | Production API smoke tests; Verify all microservices healthy on production; Seed initial production data |
| **DevOps** | Production ECS services deployed (all 8+ microservices); RDS production with Multi-AZ active; SSL certificates, custom domain, Route 53 |
| **QA** | Production smoke test (all critical paths); Load test on production (30 concurrent users); Go/No-Go sign-off |
| **MOB** | Play Store app approved + published; School parents invited to install app; FCM production push notifications tested |

### W26 · Oct 11–17 · 🏁 Soft Launch · 3 Schools · 150 Students Active
| Role | Tasks |
|------|-------|
| **PM** | Soft launch: 3 schools, 150 students; Daily monitoring standup; Escalation SLA active (P1: 2hr response) |
| **BA** | Live support for school admins + teachers; Feedback collection from Cohort 1; Document workarounds for known issues |
| **UX** | Monitor for visual feedback from live users; Quick-fix asset issues (wrong image, broken SVG); Begin post-MVP design exploration (Career Hub, Collaborative DIY) |
| **FE1** | Monitor Sentry for FE errors; Hot-fix P1 bugs same-day; 3D asset CDN cache warming |
| **FE2** | Monitor dashboard for teacher/admin issues; Notification pipeline monitoring; Hot-fix P1 dashboard bugs |
| **BE** | Hot-fix application-level bugs; Monitor application error logs (Sentry backend); API performance monitoring |
| **DevOps** | Monitor ECS + RDS metrics (CPU, memory, latency); Auto-scaling validation under real load; S3 asset delivery monitoring; CloudWatch dashboard review |
| **QA** | Live production defect tracking; P1 bug verification on production; Daily defect status to PM |
| **MOB** | Monitor app crash reports (Sentry); FCM delivery rate monitoring; App review responses on Play Store |

### W27 · Oct 18–24 · Expanded to 5+ Schools
| Role | Tasks |
|------|-------|
| **PM** | Expand to 5+ schools; Week 1 post-launch metrics review; School renewal commitment tracking |
| **BA** | Post-launch feedback analysis; Update backlog with post-MVP items; Document lessons learned |
| **UX** | Post-launch UX retrospective; Document design system v1 final state; Post-MVP Figma board: new features to design |
| **FE1** | P2 bug fixes from soft launch feedback; Performance improvements from real usage data; Content fixes (project steps, wiring diagrams) |
| **FE2** | P2 bug fixes: dashboards, assignments; Teacher onboarding UX improvements; Admin bulk import edge case fixes |
| **BE** | P2 bug fixes in microservices; API performance improvements based on real usage data |
| **DevOps** | Scale-up ECS tasks based on real load; Cost optimization review (Reserved Instances + Savings Plans); Automated backup verification |
| **QA** | Post-launch regression sweep; Performance report vs SLA targets; User acceptance confirmation from schools |
| **MOB** | App update: P2 fixes published to Play Store; User rating response management; Analytics: DAU, retention metrics |

### W28 · Oct 25–31 · 🚀 GO-LIVE — Oct 31, 2026
| Role | Tasks |
|------|-------|
| **PM** | 🚀 Official Go-Live — Oct 31, 2026; All-hands launch announcement; Press release + school comms; Post-project retrospective |
| **BA** | Post-MVP roadmap doc (Collaborative DIY, Career Hub, Coding Arena at scale); Content roadmap for remaining project content; School onboarding runbook v2 (final) |
| **UX** | All design deliverables archived in Figma; Design system v1 published as shared library; Post-MVP S1 designs: Career Hub + Collaborative DIY wireframes started |
| **FE1** | Go-live: all student features confirmed stable; Feature flag cleanup; Codebase documentation + handover notes |
| **FE2** | Go-live: teacher/admin features confirmed stable; i18n: Hindi language pack v1; Post-launch monitoring dashboard live |
| **BE** | Codebase documentation + handover notes; All APIs stable on production; Backend on-call runbook written |
| **DevOps** | Production monitoring 24/7 (CloudWatch alarms); Runbook for common incidents documented; On-call rotation established; Reserved Instance purchases approved |
| **QA** | Final go-live sign-off report; SLA compliance: 99.5% uptime confirmed; QA handover: regression suite to support team |
| **MOB** | App v1.0 stable on Play Store; DAU tracking live; Handover to support team |

---

## Key Milestones Summary

| Date | Milestone |
|------|-----------|
| May 4–10 | Auth Service live on Dev |
| May 23 | Staging env live · CI/CD active |
| Jun 13 | Edi-Quest (student onboarding) live |
| Jun 27 | Course Planet + all role dashboards live |
| Jul 18 | Block IDE + Hardware Upload Pipeline live |
| Aug 1 | DIY Lab + 3D Simulation live · Gr. 6–8 projects seeded |
| Aug 15 | ML Studio live · Pilot school onboarded (1 school) |
| Sep 5 | All 125 projects seeded · All domain arenas live |
| Sep 19 | UAT started (3 pilot schools) |
| Oct 3 | Feature freeze · UAT sign-off · Production infra provisioned |
| Oct 10 | Production deployed · Android app on Play Store |
| Oct 17 | Soft launch (3 schools · 150 students) |
| **Oct 31** | **🚀 GO-LIVE** |

---

## Post-MVP Backlog (after Oct 31)

- Collaborative DIY — real-time multi-user project builds with contribution tracking
- Interest Map expansion — multiple module recommendations, career cluster alignment
- Coding Arena at scale — leaderboards, competitions
- Career Hub — career simulations tied to Interest Map domain outputs
- Advanced AI teacher intervention tools — AI-generated insight cards, targeted nudges
- Tablet + mobile web support
- Multilingual support (Hindi language pack v1 starts W28)
- Cross-school analytics + admin benchmarking dashboard
- International rollout with multi-region compliance
- Certificate third-party validation
