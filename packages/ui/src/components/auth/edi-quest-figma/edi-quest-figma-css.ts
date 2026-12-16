/**
 * Edi-Quest welcome (Figma Desktop - 25) and results (Desktop - 13), 1440 × 1024 frames.
 * Type is Figtree, matching the Figma file (Bold / ExtraBold headings, Regular body).
 */
export const EDI_QUEST_FIGMA_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap');

.eqs-root {
  --eqs-heading-font: var(--font-figtree, var(--font-sans, 'Figtree')), 'Figtree', 'Segoe UI', system-ui, sans-serif;
  --eqs-navy: #15204a;
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: hidden;
  font-family: var(--font-figtree, var(--font-sans, 'Figtree')), 'Figtree', 'Segoe UI', system-ui, sans-serif;
  color: var(--eqs-navy);
  color-scheme: light;
  background: #e6f5fd;
}
.eqs-root *, .eqs-root *::before, .eqs-root *::after { box-sizing: border-box; }
.eqs-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: #e6f5fd var(--eqs-bg) center top / cover no-repeat;
}
.eqs-header {
  position: relative;
  z-index: 5;
  display: flex;
  height: 80px;
  align-items: center;
  justify-content: space-between;
  padding: 0 46px 0 40px;
}
.eqs-logo { display: block; height: 34px; width: auto; }
.eqs-header-right { display: flex; align-items: center; gap: 26px; }
.eqs-theme {
  display: flex;
  height: 40px;
  width: 40px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #374151;
  cursor: pointer;
}
.eqs-theme:hover { background: rgba(255, 255, 255, .6); }
.eqs-user { display: flex; align-items: center; gap: 10px; }
.eqs-user-avatar {
  display: flex;
  height: 38px;
  width: 38px;
  align-items: center;
  justify-content: center;
  border: 2px solid #fff;
  border-radius: 999px;
  background: #dbe7fb;
  color: #3b5bb5;
  box-shadow: 0 4px 10px rgba(30, 60, 120, .15);
}
.eqs-user-text { display: flex; flex-direction: column; line-height: 1.15; }
.eqs-user-name { font-size: 14px; font-weight: 700; color: #1e293b; }
.eqs-user-role { font-size: 12px; color: #64748b; }
.eqs-main { position: relative; z-index: 2; padding: 0 24px 56px; }
@media (max-width: 639px) {
  .eqs-header { height: 64px; padding: 0 14px 0 18px; }
  .eqs-logo { height: 28px; }
  .eqs-user-text { display: none; }
  .eqs-main { padding: 0 16px 40px; }
}

.eqs-title {
  margin: 0;
  font-family: var(--eqs-heading-font);
  font-size: 48px;
  font-weight: 700;
  line-height: 56px;
  letter-spacing: 0;
  color: var(--eqs-navy);
  text-align: center;
}
.eqs-title-accent {
  background: linear-gradient(90deg, #4f86fd 0%, #8462f7 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding: 0 .04em;
}
@media (max-width: 767px) {
  .eqs-title { font-size: 34px; line-height: 40px; letter-spacing: -.6px; }
}

/* ── Welcome (Desktop - 25) ─────────────────────────────────────── */
.eqw-hero { position: relative; max-width: 888px; margin: 12px auto 0; text-align: center; }
.eqw-robot {
  position: absolute;
  left: calc(50% - 537px);
  top: -8px;
  width: 232px;
  height: auto;
  user-select: none;
  pointer-events: none;
  animation: eqs-float 4.8s ease-in-out infinite;
}
@media (max-width: 1199px) {
  .eqw-robot { position: static; display: block; width: 150px; margin: 0 auto 8px; }
}
.eqw-sub { margin: 8px 0 0; font-size: 20px; font-weight: 700; line-height: 1.2; letter-spacing: 0; color: #334155; }
.eqw-desc {
  max-width: 560px;
  margin: 6px auto 0;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0;
  color: #475569;
}
.eqw-worlds-head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  margin: 28px auto 0;
}
.eqw-worlds-head::before,
.eqw-worlds-head::after {
  content: '';
  width: 76px;
  height: 1px;
  background: linear-gradient(90deg, rgba(148, 163, 184, 0), rgba(148, 163, 184, .7));
}
.eqw-worlds-head::after { transform: scaleX(-1); }
.eqw-worlds-title { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0; color: #1e1b4b; }
.eqw-worlds {
  display: grid;
  grid-template-columns: repeat(7, 160px);
  justify-content: center;
  margin: 14px auto 0;
  padding: 0;
  list-style: none;
}
.eqw-world { display: flex; flex-direction: column; align-items: center; text-align: center; }
.eqw-world-tile {
  width: 92px;
  height: 92px;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 10px 22px rgba(60, 90, 160, .1);
  transition: transform .2s ease;
}
.eqw-world:hover .eqw-world-tile { transform: translateY(-3px); }
.eqw-world-tile img { display: block; width: 100%; height: 100%; }
.eqw-world-name {
  margin: 10px 0 0;
  max-width: 142px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0;
  color: #1e293b;
}
@media (max-width: 1159px) {
  .eqw-worlds { grid-template-columns: repeat(4, 150px); row-gap: 26px; }
}
@media (max-width: 639px) {
  .eqw-worlds { grid-template-columns: repeat(2, minmax(0, 150px)); }
  .eqw-worlds-head { margin-top: 48px; gap: 12px; }
  .eqw-worlds-head::before, .eqw-worlds-head::after { width: 28px; }
  .eqw-worlds-title { font-size: 18px; white-space: nowrap; }
}
.eqw-cta-wrap { margin-top: 18px; text-align: center; }
.eqs-cta {
  display: inline-flex;
  height: 50px;
  align-items: center;
  gap: 10px;
  border: 0;
  border-radius: 14px;
  padding: 0 30px;
  background: linear-gradient(90deg, #ff7c3d 0%, #ff5302 100%);
  font-family: inherit;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0;
  color: #fff;
  box-shadow: 0 12px 26px rgba(255, 98, 26, .32);
  cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease;
}
.eqs-cta:hover { transform: translateY(-1px); box-shadow: 0 16px 30px rgba(255, 98, 26, .38); }
/* Welcome fills the window: heading and worlds stay up, the button sits on the bottom edge. */
.eqs-root:has(.eqw-hero) {
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.eqs-root:has(.eqw-hero) .eqs-main {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-bottom: 28px;
}
.eqs-root:has(.eqw-hero) .eqw-cta-wrap { margin-top: 0; }

/* ── Results (Desktop - 13) ─────────────────────────────────────── */
.eqr-head { max-width: 980px; margin: 44px auto 0; text-align: center; }
.eqr-sub { margin: 24px 0 0; font-size: 15px; line-height: 1.5; color: #475569; }
.eqr-stage {
  position: relative;
  display: grid;
  grid-template-columns: 300px minmax(0, 680px);
  column-gap: 85px;
  max-width: 1145px;
  margin: 76px auto 0;
  left: 0;
}
.eqr-edibot { position: relative; grid-row: 1 / span 2; }
.eqr-bubble {
  width: 260px;
  border: 1px solid rgba(255, 255, 255, .9);
  border-radius: 16px;
  background: rgba(255, 255, 255, .72);
  padding: 18px 20px;
  font-size: 13.5px;
  line-height: 1.4;
  color: #334155;
  box-shadow: 0 12px 28px rgba(30, 60, 120, .1);
  backdrop-filter: blur(8px);
}
.eqr-bubble strong { color: #1d4ed8; font-weight: 700; }
.eqr-bubble-hi { display: block; margin-bottom: 8px; font-size: 14px; font-weight: 800; color: #1d4ed8; }
.eqr-robot {
  display: block;
  width: 267px;
  height: auto;
  margin: 24px 0 0 24px;
  user-select: none;
  animation: eqs-float 5s ease-in-out infinite;
}
.eqr-card {
  align-self: start;
  margin-top: 31px;
  border: 1px solid rgba(255, 255, 255, .95);
  border-radius: 24px;
  background: rgba(255, 255, 255, .62);
  padding: 32px;
  box-shadow: 0 18px 40px rgba(30, 60, 120, .08);
  backdrop-filter: blur(10px);
}
.eqr-card-head { display: flex; align-items: center; gap: 12px; }
.eqr-card-icon {
  display: flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: linear-gradient(135deg, #5b8af0 0%, #2f66e8 100%);
  color: #fff;
}
.eqr-card-title { margin: 0; font-size: 22px; font-weight: 800; color: var(--eqs-navy); }
.eqr-chip {
  display: inline-block;
  margin-top: 22px;
  border-radius: 6px;
  background: #d6e4fb;
  padding: 6px 12px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .02em;
  text-transform: uppercase;
  color: #1e3a8a;
}
.eqr-area {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: rgba(255, 255, 255, .92);
  padding: 16px;
}
.eqr-area-icon {
  display: flex;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border: 1px solid #eef1f6;
  border-radius: 12px;
  background: #fff;
  font-size: 24px;
  box-shadow: 0 4px 10px rgba(30, 60, 120, .06);
}
.eqr-area-name { margin: 0; font-size: 15px; font-weight: 700; color: #1e293b; }
.eqr-traits { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 24px; }
.eqr-traits-label { font-size: 14px; color: #475569; }
.eqr-tag {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border-radius: 999px;
  padding: 8px 16px;
  font-size: 13.5px;
  font-weight: 700;
}
.eqr-tag--green { background: #d1fae5; color: #065f46; }
.eqr-tag--purple { background: #ede9fe; color: #642eba; }
.eqr-next {
  grid-column: 2;
  grid-row: 2;
  align-self: start;
  display: flex;
  align-items: center;
  gap: 20px;
  width: 870px;
  margin: 94px 0 0 -110px;
  border: 1px solid rgba(255, 255, 255, .95);
  border-radius: 22px;
  background: rgba(255, 255, 255, .86);
  padding: 24px 24px 24px 24px;
  box-shadow: 0 18px 40px rgba(30, 60, 120, .08);
}
.eqr-next-icon {
  display: flex;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #eef2ff;
  color: #4f46e5;
}
.eqr-next-copy { flex: 1; min-width: 0; }
.eqr-next-title { margin: 0; font-size: 15px; font-weight: 800; color: var(--eqs-navy); }
.eqr-next-text { margin: 6px 0 0; font-size: 12.5px; line-height: 1.4; color: #475569; }
.eqr-explore {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 18px;
  border: 0;
  border-radius: 14px;
  padding: 12px 22px 12px 28px;
  background: linear-gradient(90deg, #3e80f6 0%, #8161f6 100%);
  font: inherit;
  text-align: left;
  color: #fff;
  box-shadow: 0 12px 24px rgba(80, 100, 240, .28);
  cursor: pointer;
  transition: transform .15s ease;
}
.eqr-explore:hover { transform: translateY(-1px); }
.eqr-explore-main { display: block; font-size: 14.5px; font-weight: 800; line-height: 1.2; }
.eqr-explore-sub { display: block; font-size: 11.5px; font-weight: 500; opacity: .9; }
@media (max-width: 1279px) {
  .eqr-stage { grid-template-columns: 260px minmax(0, 1fr); column-gap: 40px; max-width: 1000px; }
  .eqr-next { margin: 48px 0 0; width: auto; }
}
@media (max-width: 899px) {
  .eqr-stage { grid-template-columns: minmax(0, 1fr); margin-top: 40px; row-gap: 24px; }
  .eqr-edibot { display: flex; align-items: flex-end; gap: 12px; grid-row: auto; }
  .eqr-card { margin-top: 0; }
  .eqr-next { grid-column: 1; grid-row: auto; }
  .eqr-robot { width: 130px; margin: 0; order: -1; }
  .eqr-bubble { width: auto; flex: 1; }
  .eqr-next { flex-wrap: wrap; margin-top: 0; }
  .eqr-explore { width: 100%; justify-content: space-between; }
  .eqr-card { padding: 22px; }
}

@keyframes eqs-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}
@media (prefers-reduced-motion: reduce) {
  .eqw-robot, .eqr-robot { animation: none; }
}

/* Results: fill the window, keep the group centered, and rest the next step on the bottom edge. */
@media (min-width: 900px) {
  .eqs-root:has(.eqr-stage) {
    height: 100dvh;
    max-height: 100dvh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .eqs-root:has(.eqr-stage) .eqs-main {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-bottom: 24px;
  }
  .eqs-root:has(.eqr-stage) .eqr-head { width: min(980px, 100%); margin-top: 8px; }
  .eqs-root:has(.eqr-stage) .eqr-sub { margin-top: 10px; }
  .eqs-root:has(.eqr-stage) .eqr-stage {
    left: 0;
    flex: 1 1 auto;
    min-height: 0;
    width: min(1180px, 100%);
    max-width: 1180px;
    margin: 12px auto 0;
    grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    column-gap: 36px;
    row-gap: 16px;
    justify-content: center;
    align-items: end;
  }
  .eqs-root:has(.eqr-stage) .eqr-edibot {
    grid-column: 1;
    grid-row: 1;
    align-self: end;
    max-height: 100%;
  }
  .eqs-root:has(.eqr-stage) .eqr-card {
    grid-column: 2;
    grid-row: 1;
    margin-top: 0;
    width: 100%;
    align-self: end;
  }
  .eqs-root:has(.eqr-stage) .eqr-bubble { width: min(260px, 100%); }
  .eqs-root:has(.eqr-stage) .eqr-robot { width: 200px; margin: 12px auto 0; }
  .eqs-root:has(.eqr-stage) .eqr-next {
    grid-column: 2;
    grid-row: 2;
    width: 100%;
    max-width: none;
    margin: 0;
    align-self: stretch;
  }
}
`;
