# LMS Chapter Progress — React Native implementation spec

Copy this file into the Edinnoverse **mobile** repo (or paste it into Cursor there).

**Goal:** add the same chapter-progress feature as school-web.  
**Constraint:** this is a new feature on an **existing React Native app**. Do **not** change how APIs are currently called, do **not** replace the HTTP/auth layer, and do **not** redesign screens. Wire progress into the LMS flows and UI that already exist.

---

## Cursor prompt (start here)

```text
Implement LMS chapter progress in this existing React Native Edinnoverse app.

CONSTRAINTS (do not violate):
- This app is already in development. Reuse the existing API client, base URL, auth token attachment, error handling, navigation, and UI components.
- Do NOT introduce a new fetch/axios stack, a new auth wrapper, or a new design system.
- Do NOT restyle chapter/home/video/ebook/DIY/assessment screens. Only add progress reporting + display on top of what is already there.
- Do NOT refactor unrelated LMS APIs (chapters list, topics, projects, assessment submit, DIY labs) unless a tiny hook is required to POST progress after an existing success path.
- Do NOT invent a client-side progress formula. The LMS backend owns weighting and rollup.
- Match school-web behavior from Edinnoverse-platform (see the rest of this file).

WHAT TO ADD:
1. Three chapter-progress API calls using the existing HTTP helper (same Bearer token, same /api/v1 base):
   - GET /lms/chapters/{chapterId}/configuration
   - GET /lms/chapters/{chapterId}/progress
   - POST /lms/component/progress
2. Report component progress from existing screens (video, ebook, DIY complete, assessment submit) with the entityId/sectionCode rules below.
3. Show overall chapter % where the UI already has (or clearly should have) a progress slot: chapter detail hero, chapter list card if it already has a progress bar, continue-learning card if it already shows progress.
4. Use GET configuration only to decide Topic Video/Ebook button visibility if those buttons already exist. Do not hide project/assessment actions based on config entityIds.

Follow the API contracts, entityId mapping, when-to-POST rules, and UI notes in this markdown file. Parse snake_case and camelCase. Never regress progress %. Fail progress POSTs silently (log only) so learning UI is never blocked.
```

---

## 1. Architecture (do not reimplement)

Progress is **server-owned**.

1. **Read config** — which sections / entities / components exist and their weights.
2. **Read snapshot** — overall chapter `%` plus breakdown.
3. **Write component progress** — video, ebook, DIY, assessment as the student uses existing screens.
4. **Display** `progressPct` from the backend in existing UI slots.

Auth and base URL: **same as the rest of this mobile app** (`Authorization: Bearer <access_token>`, `{API_BASE}/api/v1`).  
Do not call any local `progress-service`. Talk only to the LMS HTTP APIs already used by chapters/topics/projects.

Typical envelope:

```json
{ "success": true, "status": 200, "message": "...", "data": {} }
```

Response fields may be **snake_case or camelCase**. Parse both, matching how this app already maps LMS payloads if a mapper pattern exists.

---

## 2. Core APIs

Add these next to the existing LMS API module (same file or a sibling like `lms-chapter-progress-api.ts`). Use the **same** authenticated request helper the app already uses for `/lms/chapters`.

### 2.1 GET `/lms/chapters/{chapterId}/configuration`

Weight config: which components exist per topic / project / assessment.

**Use for:** Topic Video / Ebook **button visibility** (only if that component is configured for `topic.id`).  
**Do not use** config `entityId` for projects or assessment (not for visibility, not for POST `entityId`).

Mapped shape:

```ts
type SectionCode = 'TOPIC' | 'PROJECT' | 'ASSESSMENT';
type ComponentCode = 'VIDEO' | 'EBOOK' | 'DIY' | 'ASSESSMENT';

interface ChapterProgressConfiguration {
  chapterId: string;
  sections: Array<{
    id: string;
    sectionCode: SectionCode;
    sectionName: string;
    weightage: number;
    distributeEqually: boolean;
    isActive: boolean;
    entities: Array<{
      entityId: string;
      entityWeightage: number;
      components: Array<{
        id: string;
        componentCode: ComponentCode;
        componentName: string;
        weightage: number;
        isActive: boolean;
      }>;
    }>;
  }>;
}
```

Ignore inactive sections/components (`is_active` / `isActive` !== false).

### 2.2 GET `/lms/chapters/{chapterId}/progress`

Student snapshot + overall %.

```ts
interface ChapterProgressSnapshot {
  chapterId: string;
  userId?: string;
  progressPct: number; // 0–100 — THIS is what the UI shows
  status: string;      // default 'not_started'
  sections: Array<{
    sectionCode: SectionCode;
    sectionWeightage: number;
    contribution: number;
    entities: Array<{
      entityId: string;
      entityTitle: string;
      entityWeightage: number;
      entityProgress: number;
      contribution: number;
      components: Array<{
        componentCode: ComponentCode;
        componentWeightage: number;
        progressPercentage: number;
        status: string;
      }>;
    }>;
  }>;
}
```

Helpers (port logic, fit local style):

- `entityHasConfiguredComponent(config, sectionCode, entityId, componentCode)`
- `getEntityProgressPct(snapshot, sectionCode, entityId)` — available; **web does not render per-row %**
- `getComponentProgressPct(snapshot, sectionCode, entityId, componentCode)` — same

### 2.3 POST `/lms/component/progress`

Upsert one component. Backend recomputes chapter %.

Body (**camelCase**, as school-web sends):

```json
{
  "chapterId": "<uuid>",
  "entityId": "<uuid>",
  "sectionCode": "TOPIC | PROJECT | ASSESSMENT",
  "componentCode": "VIDEO | EBOOK | DIY | ASSESSMENT",
  "progressPercentage": 0,
  "lastPosition": 0
}
```

Rules:

- Clamp `%` to `0–100`, round to int.
- `lastPosition` optional; send **only for video** (seconds, `>= 0`, rounded). Omit otherwise.
- Deduplicate identical in-flight requests (same chapter + entity + section + component + pct + lastPosition).
- If `data.chapter_progress` / `data.chapterProgress` is present, replace the local snapshot so the chapter header can update without a refetch.
- **Never regress:** skip if `newPct < lastSentPct` (unless `newPct === 100`), or `newPct === lastSentPct && newPct < 100`, or another POST for this reporter is in flight.
- On failure: `console.warn` / existing logger only. Do not toast, do not block navigation.

---

## 3. entityId mapping (strict)

| `sectionCode` | `componentCode` | `entityId` | Source |
|---|---|---|---|
| `TOPIC` | `VIDEO`, `EBOOK` | Topic UUID | Existing topics list/detail: `topic.id` from `GET /lms/chapters/:id/topics` |
| `PROJECT` | `VIDEO`, `EBOOK`, `DIY` | Project UUID | Existing projects list/detail: `project.id` from `GET /lms/chapters/:id/projects` `data[].id` |
| `ASSESSMENT` | `ASSESSMENT` | Assessment UUID | Existing assessment GET: `data.id` — **never** chapter id |

Do **not** POST video/ebook nested ids (`video.id`, `ebook.id`) as `entityId`.

Video/ebook `sectionCode`: `TOPIC` unless the student opened that media from a **project** (web uses `?section=PROJECT`). Reuse whatever navigation param the RN app already has; add a `section` param only if project vs topic media currently share one screen with no discriminator.

---

## 4. When to POST (hook into existing screens)

Do not build new video/ebook/DIY/assessment screens. Add reporting to the ones that already open.

### VIDEO (`TOPIC` or `PROJECT`)

On the existing video player:

- Native / HLS / RN video: `pct = round((currentTime / duration) * 100)`. Report in **10% buckets** (10, 20, … 90). On `ended`, send **100**. Also send `lastPosition = round(currentTime)`.
- Embed / iframe / WebView with **no time events**: **10% on open**, **100% after 45 seconds** dwell (clear the timer on unmount).
- If continue-learning already passes a seek time (`lastPosition` / `t`), start playback there — do not change player UI, only honor the existing resume path if present.

### EBOOK (`TOPIC` or `PROJECT`)

If `ebookUrl` exists, POST **100% once** when the existing ebook screen mounts. No page tracking.

### DIY (`PROJECT` / `DIY`)

- Normal labs: POST **100% only** when the student completes the project (web: tap **Complete Project** after simulation). Quiz / assembly / programming stage completes must **not** change chapter DIY %.
- **BlockyCode exception:** grade **6** + chapterNumber **5**, or grade **7** + chapterNumber **6** — POST DIY **100%** when DIY is opened (`entityId` = project id).

DIY **stage** flags (quiz/assembly/programming/simulation) are a **different** API (section 5). They restore lab steps; they are not chapter %. If the RN app already implements stage-progress, leave it; only add the chapter DIY POST on complete (and the BlockyCode exception).

### ASSESSMENT (`ASSESSMENT` / `ASSESSMENT`)

After the **existing** assessment submit already succeeds (`POST /lms/chapters/:chapterId/assessment/submit`):

- `progressPercentage` = submit `percentage` clamped 0–100, or **100** if missing.
- `entityId` = assessment `data.id` only.

Do not change submit payload, scoring UI, or retake flow.

---

## 5. Related APIs (only if missing)

Implement these **only** if the mobile app does not already have them. If they exist, reuse them; do not duplicate.

### DIY stage progress (lab resume, not chapter %)

- `GET /lms/projects/stage-progress?class_id=&domain_id=&project_id=`
- `POST /lms/projects/stage-progress`  
  `{ class_id, domain_id, project_id, quiz_completed, assembly_completed, programming_completed, simulation_completed }`
- `POST /lms/projects/stage-progress/reset`  
  `{ class_id, domain_id, project_id }`

`project_id` = LMS project UUID. Skip POST if flags are unchanged.

### Resume / Continue Learning

If the app already has continue-learning, keep its UI. Optionally:

- `GET /lms/resume-activity` — `progressHint.progressPct` for the existing continue card; `resource.lastPosition` for video seek.
- `POST /lms/resume-activity` fire-and-forget when a content screen opens:

```ts
type TrackResume =
  | { activityType: 'topic_video'; chapterId: string; topicId: string; videoId?: string }
  | { activityType: 'topic_ebook'; chapterId: string; topicId: string; ebookId?: string }
  | { activityType: 'project_video'; chapterId: string; projectId: string; videoId?: string }
  | { activityType: 'project_ebook'; chapterId: string; projectId: string; ebookId?: string }
  | { activityType: 'diy'; chapterId: string; projectId: string }
  | { activityType: 'assessment'; chapterId: string; assessmentId?: string };
```

School-web tracks resume on video, ebook, and assessment open. Include `diy` on lab open if easy; do not build a new history screen unless one already exists (`GET /lms/resume-activity/history?limit=`).

---

## 6. Button visibility (existing chapter detail)

Reuse existing topic/project action buttons. Only adjust **when they show**, using this logic:

**Topics (if configuration loaded):**

- Show Video iff `entityHasConfiguredComponent(config, 'TOPIC', topic.id, 'VIDEO')`.
- Show Ebook iff `entityHasConfiguredComponent(config, 'TOPIC', topic.id, 'EBOOK')`.
- If configuration failed to load, keep current fallback: `hasVideo` / `playbackUrl` / `hlsUrl`, `hasEbook` / `ebookUrl`.

**Projects:** keep current content flags. Do **not** gate on progress-config entityId.

- Video: `hasVideo` or playback/hls URL.
- Ebook: `hasEbook` or `ebookUrl`.
- DIY: existing `diyEnabled` / lab-available logic.

If media is missing, use the app’s existing toast/alert style with these copy strings (or the app’s equivalents):

- Video is not available yet.
- Ebook is not available yet.
- DIY project is not available yet.
- Assessment is not available yet.

Do not POST progress for unavailable media.

**Topic “Completed” badge:** if the row already has a completed state, keep using LMS topic flags (`status === 'completed'` OR all present of `videoWatched` / `ebookRead` / `quizPassed`). Do **not** treat empty/unset content as complete (that inflated chapter %). Web does **not** draw per-topic progress bars from the snapshot — do not add them unless the RN row already has a bar waiting for a value.

---

## 7. Where to display `%` (do not invent new chrome)

Fit numbers into **existing** layout. If a slot does not exist, add the smallest possible text/`ProgressBar` the screen already uses — do not create a new dashboard or hero.

| Place | Value | Notes |
|---|---|---|
| Chapter detail header / stats | `round(snapshot.progressPct)` | Web: fourth stat “Progress {n}%”. Prefer GET progress; fallback existing `chapter.progress` if any. |
| Chapter list card | same `%` + fill bar | Only if the card **already** has a progress bar/label. Hydrate from GET `/lms/chapters/:id/progress` (web list currently maps `progress: 0`). Do not add bars to cards that have none. |
| Continue Learning | `progressHint.progressPct` | Only if that card already shows progress. |
| After POST | `data.chapterProgress.progressPct` | Update local snapshot so the header can refresh immediately. |
| Returning to chapter | refetch GET progress | Same as opening the chapter. |

Locked chapters: keep existing lock UI (`isUnlocked === false`). “Done” at 100% only if the card already has a done/complete badge.

Assessment card: keep questions / scores / Start–Retake. Web does not show an assessment progress bar there.

---

## 8. Suggested files (adapt to this repo’s folders)

Do not restructure the app. Add the smallest set, named like neighboring LMS files:

- LMS API helper for the three progress endpoints + mappers + `entityHasConfiguredComponent`
- A small hook (e.g. `useComponentProgressReporter`) used by video + ebook: `{ chapterId, entityId, sectionCode, componentCode }` → `reportProgress(pct, lastPosition?)`
- Call `upsertComponentProgress` from:
  - existing video `onProgress` / `onEnd`
  - existing ebook `useEffect` on mount when `ebookUrl` is set
  - existing DIY complete / BlockyCode open
  - existing assessment submit success
- Load config + snapshot in the **existing** chapter-detail data load (`Promise.all` / `allSettled` alongside topics/projects). Failures: log and continue; chapter content must still render.

Deduplicate in-flight GETs if the app already has an inflight-request util; otherwise a simple module-level `Map` is enough. Do not add Redux/Zustand solely for this unless the app already stores LMS chapter state there — then put `progressPct` + snapshot next to that chapter record.

---

## 9. Reporter pseudo-code (port this behavior)

```ts
// lastSentPct starts at 0; inFlight boolean
async function reportProgress(progressPercentage: number, lastPosition?: number) {
  if (!chapterId || !entityId) return;
  const pct = Math.max(0, Math.min(100, Math.round(progressPercentage)));
  if (pct < lastSentPct && pct < 100) return;
  if (pct === lastSentPct && pct < 100) return;
  if (inFlight) return;
  inFlight = true;
  try {
    await upsertComponentProgress({
      chapterId,
      entityId,
      sectionCode,      // TOPIC | PROJECT | ASSESSMENT
      componentCode,    // VIDEO | EBOOK | DIY | ASSESSMENT
      progressPercentage: pct,
      lastPosition,
    });
    lastSentPct = pct;
  } catch (e) {
    // log only
  } finally {
    inFlight = false;
  }
}
```

Video player bucket (native):

```ts
const pct = ended ? 100 : Math.min(100, Math.round((time / duration) * 100));
const bucket = ended ? 10 : Math.floor(pct / 10);
if (!ended && bucket <= lastReportedBucket) return;
lastReportedBucket = bucket;
reportProgress(pct, Math.round(time));
```

---

## 10. Content APIs already in the app (do not replace)

These already exist on school-web and should already exist (or close) on mobile. **Call them the way this app already does.** Progress only needs their ids:

- `GET /lms/chapters`
- `GET /lms/chapters/:id`
- `GET /lms/chapters/:id/topics`
- `GET /lms/chapters/:id/projects`
- `GET /lms/topics/:id` / `GET /lms/projects/:id` before opening media (if already done)
- `GET /lms/chapters/:id/assessment`
- `POST /lms/chapters/:id/assessment/submit` `{ answers: [{ questionId, selectedOption: 'A'|'B'|'C'|'D' }] }`

---

## 11. Out of scope

- Recalculating chapter % on device from weights
- New LMS home / chapter / player designs
- New HTTP client, env, or auth flow
- My Space / domain-wise fake stats
- Per-topic or per-project progress bars (unless already in the RN UI)
- Changing DIY lab gameplay, Blockly, or assessment questions
- Calling `progress-service` or any non-`/lms/` progress host

---

## 12. Acceptance checks

- [ ] Chapter detail shows live `progressPct` from GET progress (or POST response).
- [ ] Watching a topic video POSTs VIDEO with `sectionCode: TOPIC`, `entityId: topic.id`, 10% buckets + `lastPosition`; 100% on end.
- [ ] Project video uses `sectionCode: PROJECT` and `entityId: project.id`.
- [ ] Opening an ebook with a URL POSTs EBOOK 100% once.
- [ ] Completing a normal DIY lab POSTs DIY 100% once; stage completes do not.
- [ ] Grade 6 ch.5 / grade 7 ch.6 DIY open POSTs DIY 100% immediately.
- [ ] Assessment submit success POSTs ASSESSMENT % with `entityId = assessment.id` (not chapter id).
- [ ] Topic Video/Ebook buttons respect configuration when it loaded.
- [ ] Project buttons still use content flags, not config entityIds.
- [ ] Progress POST failure does not break playback, reading, DIY, or submit.
- [ ] Existing API helper, auth, navigation, and visual style are unchanged outside progress wiring.
- [ ] Progress never decreases in POSTs from this app.
