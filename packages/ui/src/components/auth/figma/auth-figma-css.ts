/**
 * Styles for the Figma "login" section (Desktop 1440 × 1024 frames).
 * Hero art is laid out in the frame's own coordinates (% of 760 × 1024, type in cqw)
 * so it scales as one picture; the form column uses fixed Figma sizes.
 */
export const AUTH_FIGMA_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap');

.afs-root {
  --afs-orange: #f26a1b;
  --afs-orange-deep: #dc5a0f;
  --afs-ink: #1e1e1e;
  --afs-navy: #1b1f4a;
  --afs-body: #4b5563;
  --afs-muted: #6b7280;
  --afs-line: #e5e7eb;
  --afs-heading-font: var(--font-figtree, var(--font-sans, 'Figtree')), 'Figtree', 'Segoe UI', system-ui, sans-serif;
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: hidden;
  font-family: var(--font-figtree, var(--font-sans, 'Figtree')), 'Figtree', 'Segoe UI', system-ui, sans-serif;
  color: var(--afs-ink);
  color-scheme: light;
  background: #f4f8fd;
}
.afs-root *, .afs-root *::before, .afs-root *::after { box-sizing: border-box; }

/* Sky art — height-fitted so the left composition lines up with the hero. */
.afs-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-color: #f4f8fd;
  background-image: var(--afs-bg);
  background-repeat: no-repeat;
  /* Height-fitted (1440 × 1024 art), but never narrower than the window. */
  background-size: max(140.625vh, 100vw) auto;
  background-position: left top;
}
.afs--center .afs-bg {
  background-size: max(140.625vh, calc(100vw + 29.3vh)) auto;
  background-position: -29.3vh top;
}
@media (max-width: 1023px) {
  .afs-bg { background-position: -36vh top; }
}

/* Header: logo left, theme toggle right */
.afs-header {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  z-index: 5;
  display: flex;
  height: 80px;
  align-items: center;
  justify-content: space-between;
  padding: 0 46px 0 40px;
}
.afs-logo { display: block; height: 34px; width: auto; }
.afs-theme {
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
  transition: background-color .15s ease;
}
.afs-theme:hover { background: rgba(255, 255, 255, .6); }
@media (max-width: 639px) {
  .afs-header { height: 64px; padding: 0 14px 0 18px; }
  .afs-logo { height: 28px; }
}

/* ── Hero (split variant, ≥ 1024 px) ─────────────────────────────── */
.afs-hero {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 1;
  display: none;
  width: min(74.22vh, 54vw);
  aspect-ratio: 760 / 1024;
  container-type: inline-size;
}
@media (min-width: 1024px) { .afs-hero { display: block; } }
.afs-hero-copy {
  position: absolute;
  left: 5.26%;
  top: 18.6%;
  width: 80%;
}
.afs-hero-title {
  margin: 0;
  font-family: var(--afs-heading-font);
  font-size: 7.1cqw;
  font-weight: 800;
  line-height: 1.13;
  letter-spacing: -0.025em;
  color: #161b3d;
}
.afs-hero-title-accent {
  display: block;
  background: linear-gradient(90deg, #3b6ef2 0%, #7a5ff5 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding-bottom: .08em;
}
.afs-hero-sub {
  margin: 1.9cqw 0 0;
  font-size: 2.5cqw;
  line-height: 1.3;
  color: var(--afs-body);
}
.afs-hero-watch {
  display: inline-flex;
  height: 6.3cqw;
  align-items: center;
  gap: 1.4cqw;
  margin-top: 2.9cqw;
  padding: 0 2.6cqw;
  border-radius: 1.3cqw;
  background: #fff;
  box-shadow: 0 6px 18px rgba(30, 60, 120, .1);
  font-size: 2cqw;
  font-weight: 600;
  color: var(--afs-ink);
  text-decoration: none;
  transition: transform .15s ease, box-shadow .15s ease;
}
.afs-hero-watch:hover { transform: translateY(-1px); box-shadow: 0 10px 22px rgba(30, 60, 120, .14); }
.afs-hero-watch-icon { width: 2.5cqw; height: 2.5cqw; color: var(--afs-orange); }
.afs-hero-note {
  margin: 2.9cqw 0 0;
  font-size: 1.75cqw;
  color: var(--afs-muted);
}
.afs-hero-connector {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.afs-hero-connector path {
  fill: none;
  stroke: #9aa3b5;
  stroke-width: 1.4;
  stroke-dasharray: 5 6;
  vector-effect: non-scaling-stroke;
}
.afs-badge {
  position: absolute;
  display: flex;
  width: 12.9cqw;
  height: 12.9cqw;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 2.1cqw;
  box-shadow: 0 10px 24px rgba(80, 100, 180, .1);
  backdrop-filter: blur(6px);
  text-align: center;
}
.afs-badge-icon { width: 3.3cqw; height: 3.3cqw; }
.afs-badge-title { margin-top: 1.1cqw; font-size: 1.6cqw; font-weight: 700; line-height: 1.1; color: var(--afs-ink); }
.afs-badge-sub { margin-top: .3cqw; font-size: 1.25cqw; line-height: 1.1; color: var(--afs-body); }
.afs-badge--build { left: 72.4%; top: 37.8%; background: rgba(222, 225, 255, .88); }
.afs-badge--build .afs-badge-icon { color: #2f6fed; }
.afs-badge--track { left: 65%; top: 55.3%; background: rgba(255, 244, 228, .92); }
.afs-badge--track .afs-badge-icon { color: #f28a1e; }
.afs-badge--learn { left: 71.05%; top: 73.4%; background: rgba(249, 229, 243, .9); }
.afs-badge--learn .afs-badge-icon { color: #6b4cf6; }
.afs-hero-robot {
  position: absolute;
  left: 25.8%;
  top: 55.4%;
  width: 36.3%;
  height: auto;
  user-select: none;
  filter: drop-shadow(0 18px 24px rgba(40, 70, 140, .14));
}

/* ── Form column ─────────────────────────────────────────────────── */
.afs-main {
  position: relative;
  z-index: 2;
  display: flex;
  min-height: 100vh;
  min-height: 100dvh;
  align-items: center;
  justify-content: center;
  padding: 96px 20px 56px;
}
@media (min-width: 1024px) {
  /* Figma: the form starts ~22 % down the frame, right column centred. */
  .afs--split .afs-main { align-items: flex-start; padding: max(96px, 21.6vh) 4.3% 64px 50%; }
}
.afs--center .afs-main { align-items: flex-start; padding-top: 112px; }
@media (max-width: 639px) {
  .afs-main, .afs--center .afs-main { padding: 84px 16px 40px; }
}
.afs-panel {
  width: 100%;
  max-width: 400px;
  border-radius: 20px;
}
@media (max-width: 1023px) {
  /* No hero beside the form: give it a soft card so it reads over the art. */
  .afs--split .afs-panel {
    padding: 28px 24px;
    background: rgba(255, 255, 255, .78);
    box-shadow: 0 18px 40px rgba(40, 70, 140, .1);
    backdrop-filter: blur(10px);
  }
}
.afs-narrow { max-width: 376px; margin: 0 auto; }

.afs-title {
  margin: 0;
  font-family: var(--afs-heading-font);
  font-size: 28px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: var(--afs-ink);
}
.afs-title--navy { font-size: 30px; color: var(--afs-navy); }
.afs-sub { margin: 12px 0 0; font-size: 14px; line-height: 1.4; color: var(--afs-muted); }
.afs-section-title { margin: 0; font-size: 20px; font-weight: 700; line-height: 1.2; color: var(--afs-navy); }

.afs-form { display: flex; flex-direction: column; gap: 18px; }
.afs-label {
  display: block;
  margin-bottom: 9px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.2;
  color: var(--afs-ink);
}
.afs--center .afs-label { margin-bottom: 8px; font-size: 12.5px; font-weight: 600; }
.afs-field { position: relative; }
.afs-input {
  display: block;
  width: 100%;
  height: 48px;
  border: 1px solid var(--afs-line);
  border-radius: 10px;
  background: #fff;
  padding: 0 16px;
  font: inherit;
  font-size: 15px;
  color: var(--afs-ink);
  outline: none;
  box-shadow: 0 1px 2px rgba(16, 24, 40, .03);
  transition: border-color .15s ease, box-shadow .15s ease;
}
.afs--center .afs-input { height: 44px; font-size: 14px; border-color: #e3e7ee; }
.afs-input::placeholder { color: #7c8494; opacity: 1; }
.afs-input:focus { border-color: var(--afs-orange); box-shadow: 0 0 0 3px rgba(242, 106, 27, .14); }
.afs-input--icon { padding-left: 46px; }
.afs-input--trail { padding-right: 46px; }
.afs-input--error { border-color: #ef4444; background: #fef2f2; }
.afs-input[readonly] { background: #f6f8fb; color: var(--afs-body); cursor: default; }
.afs-input-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  width: 20px;
  height: 20px;
  transform: translateY(-50%);
  color: var(--afs-body);
  pointer-events: none;
}
.afs-input-trail {
  position: absolute;
  right: 12px;
  top: 50%;
  display: flex;
  transform: translateY(-50%);
  border: 0;
  background: none;
  padding: 4px;
  color: var(--afs-body);
  cursor: pointer;
}
.afs-error { margin: 6px 0 0; font-size: 12.5px; line-height: 1.35; color: #dc2626; }
.afs-note { margin: 6px 0 0; font-size: 12.5px; line-height: 1.35; color: var(--afs-muted); }
.afs-note--ok { color: #059669; }
.afs-note--info { color: #0284c7; }
.afs-alert {
  border: 1px solid #fecaca;
  border-radius: 10px;
  background: #fef2f2;
  padding: 10px 14px;
  font-size: 13px;
  color: #b91c1c;
}

.afs-link {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: var(--afs-orange);
  cursor: pointer;
  text-decoration: none;
}
.afs-link:hover { color: var(--afs-orange-deep); }
.afs-link:disabled { opacity: .5; cursor: not-allowed; }
.afs-link--u { text-decoration: underline; text-underline-offset: 3px; }
.afs-muted-link {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-size: 13px;
  color: var(--afs-body);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.afs-muted-link:hover { color: var(--afs-ink); }

.afs-btn {
  display: inline-flex;
  width: 100%;
  height: 50px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 0;
  border-radius: 10px;
  background: var(--afs-orange);
  font: inherit;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  box-shadow: 0 8px 18px rgba(242, 106, 27, .26);
  cursor: pointer;
  transition: background-color .15s ease, transform .15s ease;
}
.afs--center .afs-btn { height: 48px; font-size: 15px; }
.afs-btn:hover:not(:disabled) { background: var(--afs-orange-deep); }
.afs-btn:active:not(:disabled) { transform: translateY(1px); }
.afs-btn:disabled { opacity: .55; cursor: not-allowed; }
.afs-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #fff;
  border-top-color: transparent;
  border-radius: 999px;
  animation: afs-spin .8s linear infinite;
}
@keyframes afs-spin { to { transform: rotate(360deg); } }
.afs-foot { margin-top: 24px; text-align: center; font-size: 14px; color: var(--afs-body); }

/* Role cards (Figma "Join edinnoverse") */
.afs-roles { display: flex; flex-direction: column; gap: 16px; }
.afs-role {
  display: flex;
  width: 100%;
  min-height: 90px;
  align-items: center;
  gap: 16px;
  border: 1px solid #e7eaf0;
  border-radius: 12px;
  background: #fff;
  padding: 14px 16px;
  font: inherit;
  text-align: left;
  box-shadow: 0 2px 8px rgba(16, 24, 40, .03);
  cursor: pointer;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.afs-role:hover { border-color: #f6b48c; }
.afs-role--on { border: 2px solid var(--afs-orange); padding: 13px 15px; box-shadow: 0 6px 18px rgba(242, 106, 27, .12); }
.afs-role-icon {
  display: flex;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #f2f4f8;
  color: #2a3350;
}
.afs-role-icon--orange { background: #ffefe5; color: var(--afs-orange); }
.afs-role-title { display: block; font-size: 16px; font-weight: 700; color: var(--afs-navy); }
.afs-role-desc { display: block; margin-top: 4px; font-size: 13px; line-height: 1.4; color: var(--afs-body); }
.afs-radio {
  display: flex;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  margin-left: auto;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #c9ced8;
  border-radius: 999px;
}
.afs-role--on .afs-radio { border-color: var(--afs-orange); }
.afs-role--on .afs-radio::after { content: ''; width: 10px; height: 10px; border-radius: 999px; background: var(--afs-orange); }
.afs-box { border: 1px solid #e7eaf0; border-radius: 12px; background: #fff; padding: 16px; }
.afs-hint { margin: 12px 0 0; font-size: 13px; line-height: 1.4; color: var(--afs-body); }

.afs-grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 479px) { .afs-grid3 { grid-template-columns: minmax(0, 1fr); } }

/* Verify email */
.afs-otp { display: flex; flex-wrap: wrap; gap: 8px; }
.afs-otp-box {
  width: 48px;
  height: 48px;
  border: 1px solid #e3e7ee;
  border-radius: 8px;
  background: #fff;
  font: inherit;
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  color: var(--afs-ink);
  outline: none;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.afs-otp-box::placeholder { color: #b7bdc8; }
.afs-otp-box:focus { border-color: var(--afs-orange); box-shadow: 0 0 0 3px rgba(242, 106, 27, .14); }
@media (max-width: 379px) { .afs-otp-box { width: 42px; height: 44px; } }
.afs-email { margin: 6px 0 0; font-size: 16px; font-weight: 700; color: var(--afs-orange); word-break: break-all; }

/* Register details: pull the form up and tighten fields so the page does not scroll far. */
.afs--compact.afs--center .afs-main {
  align-items: flex-start;
  padding: 84px 16px 12px;
}
.afs--compact .afs-panel { max-width: 440px; }
.afs--compact .afs-title--navy { font-size: 24px; line-height: 1.1; }
.afs--compact .afs-sub { margin-top: 2px; font-size: 13px; line-height: 1.3; }
.afs--compact .afs-form { gap: 8px; }
.afs--compact.afs--center .afs-label { margin-bottom: 3px; font-size: 12px; }
.afs--compact.afs--center .afs-input,
.afs--compact .afs-phone-control { height: 36px; }
.afs--compact .afs-note { margin-top: 2px; font-size: 11px; line-height: 1.25; }
.afs--compact.afs--center .afs-btn { height: 40px; font-size: 14px; }
.afs--compact .afs-foot { margin-top: 8px; }

/* Custom selects: keep the chevron on the right, vertically centered. */
.afs-input.afs-select {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-right: 36px;
  text-align: left;
}
.afs-input.afs-select > span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.afs-input.afs-select > svg {
  position: absolute;
  right: 14px;
  top: 50%;
  width: 16px;
  height: 16px;
  margin: 0;
  flex-shrink: 0;
  transform: translateY(-50%);
  pointer-events: none;
}
.afs-input.afs-select > svg.rotate-180 {
  transform: translateY(-50%) rotate(180deg);
}
`;
