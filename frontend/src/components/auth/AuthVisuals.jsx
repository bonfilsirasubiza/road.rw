// frontend/src/components/auth/AuthVisuals.jsx

import { forwardRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Globe2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

/* =========================================================
   RESPONSIVE MEDIA HOOK
========================================================= */

export function useMedia(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return false;
    }

    return window.matchMedia(query).matches;
  });

  // Retained as a compatibility helper.
  // Components using this hook receive the initial screen value.
  return matches;
}

/* =========================================================
   SHARED CONSTANTS
========================================================= */

export const HEART_PATH =
  'M12 21s-7.5-4.6-9.8-9.3A5.6 5.6 0 0 1 12 6.4a5.6 5.6 0 0 1 9.8 5.3C19.5 16.4 12 21 12 21z';

export const WORDS = [
  'Loving',
  'Dating',
  'Friendship',
  'Experience',
  'Romance',
];

export const BUBBLES = [];

export const PETALS = [];

export const GENERIC_NAMES = new Set([
  'info',
  'admin',
  'contact',
  'hello',
  'mail',
  'support',
  'user',
  'test',
  'office',
  'team',
]);

export const nameFromEmail = (email) => {
  const part = ((email || '').split('@')[0] || '')
    .split(/[._\-+\d]+/)
    .filter(Boolean)[0] || '';

  if (part.length < 2 || GENERIC_NAMES.has(part.toLowerCase())) {
    return '';
  }

  return part[0].toUpperCase() + part.slice(1).toLowerCase();
};

export const timeGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';

  return 'Good evening';
};

// Retained for compatibility with existing imports.
export const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;

  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};

// Retained for compatibility with existing imports.
export const buildHeart = () => new Float32Array(0);

/* =========================================================
   ANIMATED HEARTS — 5 MOTION TYPES
========================================================= */

// Motion types paired with their per-index placement class.
// Each heart gets a distinct top/left/width/delay so nothing moves in sync.
const HEART_MOTIONS = [
  // Rising — drift upward, fade in/out (8s loop)
  { type: 'rise', count: 4 },
  // Drifting — float sideways + up (10s loop)
  { type: 'drift', count: 3 },
  // Pulsing — breathe in place (3.4s loop)
  { type: 'pulse', count: 3 },
  // Spinning — slow 360° rotation (12s loop)
  { type: 'spin', count: 2 },
  // Bobbing — gentle vertical bounce (4.5s loop)
  { type: 'bob', count: 3 },
];

export function FloatingHearts() {
  let globalIndex = 0;

  return (
    <div className="lg-hearts" aria-hidden="true">
      {HEART_MOTIONS.map(({ type, count }) =>
        Array.from({ length: count }).map((_, i) => {
          const idx = globalIndex++;
          const key = `${type}-${i}`;

          return (
            <svg
              key={key}
              className={`lg-heart lg-heart-${type} lg-heart-${type}-${i + 1}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              style={{ '--idx': idx }}
            >
              <path d={HEART_PATH} />
            </svg>
          );
        })
      )}
    </div>
  );
}

/* =========================================================
   SIMPLE STATIC BACKGROUNDS (with breathing blobs + hearts)
========================================================= */

export function LoveBackground() {
  return (
    <div className="lg-static-background" aria-hidden="true">
      <div className="lg-background-shape lg-background-shape-one" />
      <div className="lg-background-shape lg-background-shape-two" />
      <div className="lg-background-shape lg-background-shape-three" />
      <FloatingHearts />
    </div>
  );
}

export function SimpleLoveBackground() {
  return (
    <div className="lg-static-background" aria-hidden="true">
      <div className="lg-background-shape lg-background-shape-one" />
      <div className="lg-background-shape lg-background-shape-two" />
      <FloatingHearts />
    </div>
  );
}

/* =========================================================
   LOGIN FIELD
========================================================= */

export const LoginField = forwardRef(function LoginField(
  {
    id,
    label,
    icon: Icon,
    error,
    right,
    ...props
  },
  ref
) {
  return (
    <div className="lg-field-group">
      {label && (
        <label className="lg-label" htmlFor={id}>
          {label}
        </label>
      )}

      <div className={`lg-field ${error ? 'invalid' : ''}`}>
        {Icon && (
          <Icon
            className="lg-field-icon"
            aria-hidden="true"
          />
        )}

        <input
          ref={ref}
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />

        {right}
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="lg-error"
          role="alert"
        >
          <AlertCircle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
});

/* =========================================================
   TRUST INFORMATION
========================================================= */

export const TRUST = [
  {
    Icon: ShieldCheck,
    label: 'Safe & Secure',
  },
  {
    Icon: Users,
    label: 'Real People',
  },
  {
    Icon: Globe2,
    label: 'Across Rwanda',
  },
];

/* =========================================================
   WELCOME SLIDES
========================================================= */

export const SLIDES = [
  {
    id: 'start',
    eyebrow: 'Your story is waiting',
    headline: ['Someone is hoping', 'you will say hello.'],
    description:
      'Every meaningful connection began with one brave message. Yours can begin today, and you are more ready than you think.',
    steps: [
      'Sign in and pick up where you left off',
      'Send one honest hello',
      'Let the conversation find its own pace',
    ],
    quote: 'One small hello can change your whole year.',
    next: 'why being yourself works',
  },
  {
    id: 'real',
    eyebrow: 'Be yourself, fully',
    headline: ['Be yourself.', 'The right people', 'will lean in.'],
    description:
      'You do not need a perfect profile or a clever opener. People remember warmth, honesty and a good laugh.',
    steps: [
      'Say what you actually care about',
      'Ask something you are curious about',
      'Celebrate the small wins',
    ],
    quote: 'The right people never ask you to shrink.',
    next: 'what happens when you keep going',
  },
  {
    id: 'grow',
    eyebrow: 'Small steps, real progress',
    headline: ['Every conversation', 'makes you braver.'],
    description:
      'Confidence is built one chat at a time. Some will fade, some will surprise you, and each one shows you what you are looking for.',
    steps: [
      'Show up for ten minutes today',
      'Reply to the message you have been putting off',
      'Notice what makes you smile',
    ],
    quote: 'Showing up is the hardest part, and you are already here.',
    next: 'where this road leads',
  },
  {
    id: 'home',
    eyebrow: 'A place to land',
    headline: [
      'Every road feels shorter',
      'when you walk it together.',
    ],
    description:
      'Whether you are starting over or starting fresh, there is a place here for the person you are becoming.',
    steps: [
      'Sign in on the right',
      'Say hello to someone new',
      'Come back tomorrow and see who replied',
    ],
    quote: 'Home is not a place. It is the people who welcome you.',
    next: 'sign in',
  },
];

/* =========================================================
   AUTHENTICATION STYLES
========================================================= */

export const AUTH_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,800&family=Inter:wght@400;500;600;700;800&display=swap');

.lg-page {
  --red: #D80F45;
  --red-d: #B8002F;
  --red-soft: #FFF0F4;
  --red-line: #F2C8D4;
  --ink: #171717;
  --mute: #737373;
  --line: #EAEAEA;
  --white: #FFFFFF;

  position: relative;
  isolation: isolate;
  width: 100%;
  min-height: 100vh;
  overflow: hidden;
  background: #FFFFFF;
  color: var(--ink);
  font-family: Inter, system-ui, sans-serif;
}

.lg-page *,
.lg-page *::before,
.lg-page *::after {
  box-sizing: border-box;
}

.lg-page button,
.lg-page input,
.lg-page select,
.lg-page textarea {
  font-family: inherit;
}

.lg-page button:focus-visible,
.lg-page a:focus-visible,
.lg-page input:focus-visible,
.lg-page select:focus-visible,
.lg-page textarea:focus-visible {
  outline: 2px solid var(--red);
  outline-offset: 3px;
}

/* Background */

.lg-bg {
  position: absolute;
  inset: 0;
  z-index: -2;
  background: #FFFFFF;
}

.lg-static-background {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.lg-background-shape {
  position: absolute;
  border-radius: 50%;
  background: var(--red-soft);
  animation: lg-blob-breathe 10s ease-in-out infinite;
}

.lg-background-shape-one {
  width: 380px;
  height: 380px;
  top: 8%;
  right: 8%;
  opacity: .55;
  animation-delay: 0s;
}

.lg-background-shape-two {
  width: 260px;
  height: 260px;
  left: 5%;
  bottom: 5%;
  opacity: .4;
  animation-delay: 2.5s;
}

.lg-background-shape-three {
  width: 180px;
  height: 180px;
  top: 45%;
  left: 35%;
  opacity: .22;
  animation-delay: 5s;
}

@keyframes lg-blob-breathe {
  0%, 100% { transform: scale(1) translate(0, 0); }
  50%      { transform: scale(1.15) translate(10px, -14px); }
}

/* =========================================================
   FLOATING HEARTS — 5 distinct motions
   ========================================================= */

.lg-hearts {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.lg-heart {
  position: absolute;
  color: var(--red);
  opacity: 0;
  will-change: transform, opacity;
}

/* ----- Rising (4 hearts, 8s loop) ----- */
.lg-heart-rise {
  animation: lg-heart-rise 8s ease-in-out infinite;
}

@keyframes lg-heart-rise {
  0%   { transform: translateY(0) scale(.6) rotate(-8deg); opacity: 0; }
  12%  { opacity: .22; }
  50%  { transform: translateY(-38px) scale(1.05) rotate(6deg); opacity: .26; }
  85%  { opacity: .16; }
  100% { transform: translateY(-80px) scale(.7) rotate(-8deg); opacity: 0; }
}

.lg-heart-rise-1 { top: 20%; right: 22%; width: 28px; height: 28px; animation-delay: 0s; }
.lg-heart-rise-2 { top: 58%; right: 34%; width: 16px; height: 16px; animation-delay: 2.2s; }
.lg-heart-rise-3 { top: 36%; right: 10%; width: 22px; height: 22px; animation-delay: 4.4s; }
.lg-heart-rise-4 { top: 72%; right: 14%; width: 18px; height: 18px; animation-delay: 6.1s; }

/* ----- Drifting (3 hearts, 10s loop) ----- */
.lg-heart-drift {
  animation: lg-heart-drift 10s ease-in-out infinite;
}

@keyframes lg-heart-drift {
  0%   { transform: translate(0, 0) rotate(0) scale(.9); opacity: 0; }
  15%  { opacity: .18; }
  50%  { transform: translate(-24px, -18px) rotate(10deg) scale(1.1); opacity: .22; }
  85%  { opacity: .12; }
  100% { transform: translate(-48px, -34px) rotate(-6deg) scale(.85); opacity: 0; }
}

.lg-heart-drift-1 { top: 28%; left: 8%;  width: 20px; height: 20px; animation-delay: 0.6s; }
.lg-heart-drift-2 { top: 62%; left: 16%; width: 14px; height: 14px; animation-delay: 3.2s; }
.lg-heart-drift-3 { top: 44%; left: 4%;  width: 18px; height: 18px; animation-delay: 5.8s; }

/* ----- Pulsing (3 hearts, 3.4s loop) ----- */
.lg-heart-pulse {
  animation: lg-heart-pulse 3.4s ease-in-out infinite;
}

@keyframes lg-heart-pulse {
  0%, 100% { transform: scale(1); opacity: .16; }
  50%      { transform: scale(1.35); opacity: .28; }
}

.lg-heart-pulse-1 { top: 14%; left: 48%; width: 22px; height: 22px; animation-delay: 0s; }
.lg-heart-pulse-2 { top: 80%; right: 40%; width: 18px; height: 18px; animation-delay: 1.2s; }
.lg-heart-pulse-3 { top: 66%; left: 44%; width: 14px; height: 14px; animation-delay: 2.1s; }

/* ----- Spinning (2 hearts, 12s loop) ----- */
.lg-heart-spin {
  animation: lg-heart-spin 12s linear infinite;
}

@keyframes lg-heart-spin {
  0%   { transform: rotate(0) scale(1); opacity: .12; }
  50%  { transform: rotate(180deg) scale(1.15); opacity: .2; }
  100% { transform: rotate(360deg) scale(1); opacity: .12; }
}

.lg-heart-spin-1 { top: 10%; right: 40%; width: 20px; height: 20px; animation-delay: 0s; }
.lg-heart-spin-2 { top: 86%; left: 22%; width: 16px; height: 16px; animation-delay: 3s; }

/* ----- Bobbing (3 hearts, 4.5s loop) ----- */
.lg-heart-bob {
  animation: lg-heart-bob 4.5s ease-in-out infinite;
}

@keyframes lg-heart-bob {
  0%, 100% { transform: translateY(0) rotate(-3deg); opacity: .16; }
  50%      { transform: translateY(-16px) rotate(3deg); opacity: .26; }
}

.lg-heart-bob-1 { top: 50%; right: 4%;  width: 24px; height: 24px; animation-delay: 0s; }
.lg-heart-bob-2 { top: 8%;  left: 30%;  width: 16px; height: 16px; animation-delay: 1.5s; }
.lg-heart-bob-3 { top: 90%; right: 24%; width: 14px; height: 14px; animation-delay: 2.7s; }

/* Reduced motion: hearts become static at low opacity */
@media (prefers-reduced-motion: reduce) {
  .lg-heart {
    animation: none !important;
    opacity: .14 !important;
  }
  .lg-background-shape {
    animation: none !important;
  }
}

/* Main layout */

.lg-layout {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(340px, 450px);
  align-items: center;
  gap: clamp(32px, 6vw, 88px);
  width: min(100%, 1440px);
  min-height: 100vh;
  margin: 0 auto;
  padding: 48px clamp(24px, 6vw, 88px);
}

.lg-left {
  position: relative;
  min-width: 0;
  max-width: 620px;
}

.lg-right {
  width: 100%;
  min-width: 0;
}

.lg-heartline {
  display: none;
}

/* Brand */

.lg-brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: var(--ink);
  text-decoration: none;
}

.lg-logo {
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border-radius: 16px;
  background: var(--red);
  color: #FFFFFF;
}

.lg-logo b {
  font-family: Fraunces, Georgia, serif;
  font-size: 28px;
  font-weight: 800;
}

.lg-brand-text {
  font-family: Fraunces, Georgia, serif;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -1.2px;
}

.lg-brand-text i {
  color: var(--red);
  font-style: normal;
}

/* Welcome content */

.lg-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 14px;
  color: var(--red);
  font-size: .76rem;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
}

.lg-headline {
  max-width: 650px;
  margin: 0 0 16px;
  color: var(--ink);
  font-family: Fraunces, Georgia, serif;
  font-size: clamp(2.5rem, 4.5vw, 4.3rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -1.8px;
}

.lg-headline span {
  display: block;
}

.lg-headline i {
  color: var(--red);
  font-style: normal;
}

.lg-desc {
  max-width: 540px;
  margin: 0;
  color: #666666;
  font-size: .98rem;
  line-height: 1.8;
}

.lg-steps {
  display: grid;
  gap: 12px;
  margin: 26px 0 0;
  padding: 0;
  list-style: none;
}

.lg-steps li {
  display: flex;
  align-items: center;
  gap: 11px;
  color: var(--ink);
  font-size: .9rem;
  line-height: 1.5;
}

.lg-steps .chk {
  display: grid;
  place-items: center;
  flex: none;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  background: var(--red-soft);
  color: var(--red);
}

.lg-quote {
  margin: 24px 0 0;
  padding-left: 15px;
  border-left: 3px solid var(--red);
  color: #666666;
  font-family: Fraunces, Georgia, serif;
  font-size: 1.05rem;
  line-height: 1.6;
}

/* Slides */

.lg-slides-wrap {
  margin-top: 42px;
}

.lg-slides {
  position: relative;
  min-height: 390px;
}

.lg-slide {
  display: none;
}

.lg-slide.on {
  display: block;
}

.lg-slide[aria-hidden="true"] {
  display: none;
}

.lg-reveal {
  opacity: 1;
  transform: none;
}

.lg-trust {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  margin: 28px 0 0;
  padding: 18px 0 0;
  border-top: 1px solid var(--line);
  list-style: none;
}

.lg-trust li {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #555555;
  font-size: .8rem;
  font-weight: 600;
}

.lg-trust svg {
  color: var(--red);
}

.lg-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 22px;
}

.lg-progress {
  display: flex;
  align-items: center;
  gap: 12px;
}

.lg-dots {
  display: flex;
  align-items: center;
  gap: 7px;
}

.lg-dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 99px;
  background: #D9D9D9;
  cursor: pointer;
}

.lg-dot.on {
  width: 25px;
  background: var(--red);
}

.lg-count {
  color: var(--mute);
  font-size: .75rem;
  font-weight: 700;
}

.lg-next {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 42px;
  padding: 0 17px;
  border: 1px solid var(--red-line);
  border-radius: 999px;
  background: #FFFFFF;
  color: var(--red);
  font-size: .78rem;
  font-weight: 700;
  cursor: pointer;
}

.lg-next.go {
  background: var(--red);
  color: #FFFFFF;
  border-color: var(--red);
}

/* Mobile welcome */

.lg-mobile-intro {
  display: none;
}

/* Authentication card */

.lg-card-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}

.lg-card {
  position: relative;
  width: 100%;
  padding: 34px 30px;
  border: 1px solid #EEEEEE;
  border-radius: 25px;
  background: #FFFFFF;
  box-shadow: 0 12px 45px rgba(0, 0, 0, .07);
}

.lg-card-wrap .lg-blob {
  display: none;
}

.lg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.lg-head > div:first-child {
  min-width: 0;
}

.lg-head .lg-orb {
  margin: 0;
}

.lg-title {
  margin: 0;
  color: var(--ink);
  font-family: Fraunces, Georgia, serif;
  font-size: 1.9rem;
  font-weight: 800;
  line-height: 1.2;
}

.lg-subtitle {
  margin: 9px 0 0;
  color: var(--mute);
  font-size: .88rem;
  line-height: 1.6;
}

.lg-orb {
  display: grid;
  place-items: center;
  width: 74px;
  height: 74px;
  margin: 0 auto 17px;
  border-radius: 50%;
  background: var(--red-soft);
}

.lg-orb-body {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
}

.lg-orb-core {
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background: var(--red);
  color: #FFFFFF;
}

/* Status messages */

.lg-status {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid;
  border-radius: 12px;
  font-size: .82rem;
  line-height: 1.5;
}

.lg-status svg {
  flex: none;
  margin-top: 2px;
}

.lg-status.error {
  border-color: var(--red-line);
  background: var(--red-soft);
  color: var(--red-d);
}

.lg-status.success {
  border-color: var(--red-line);
  background: var(--red-soft);
  color: var(--ink);
}

.lg-status.success svg {
  color: var(--red);
}

/* Form */

.lg-form {
  display: grid;
  gap: 16px;
  min-width: 0;
  margin-top: 20px;
}

.lg-label {
  display: block;
  margin: 0 0 6px 3px;
  color: var(--ink);
  font-size: .72rem;
  font-weight: 800;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.lg-field {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  height: 54px;
  padding: 0 13px;
  border: 1.5px solid var(--red-line);
  border-radius: 14px;
  background: #FFFFFF;
}

.lg-field:hover,
.lg-field:focus-within {
  border-color: var(--red);
}

.lg-field:focus-within {
  outline: 2px solid rgba(216, 15, 69, .12);
}

.lg-field.invalid {
  border-color: var(--red);
  background: var(--red-soft);
}

.lg-field-icon {
  flex: none;
  width: 18px;
  height: 18px;
  color: var(--mute);
}

.lg-page .lg-field input,
.lg-page .lg-field select,
.lg-page .lg-field textarea {
  display: block;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0 !important;
  border-radius: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
  background: transparent !important;
  color: var(--ink);
  font: 500 .95rem Inter, sans-serif;
}

.lg-page .lg-field select {
  padding-right: 18px;
  cursor: pointer;
}

.lg-page .lg-field textarea {
  height: auto;
  min-height: 90px;
  padding: 12px 0;
  resize: vertical;
  line-height: 1.6;
}

.lg-page .lg-field input::placeholder,
.lg-page .lg-field textarea::placeholder {
  color: #9A9A9A;
  opacity: 1;
}

.lg-page .lg-field input:disabled,
.lg-page .lg-field select:disabled,
.lg-page .lg-field textarea:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.lg-page .lg-field input::-ms-reveal,
.lg-page .lg-field input::-ms-clear {
  display: none;
}

.lg-page .lg-field input:-webkit-autofill,
.lg-page .lg-field input:-webkit-autofill:hover,
.lg-page .lg-field input:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--ink);
  caret-color: var(--ink);
  -webkit-box-shadow: 0 0 0 60px #FFFFFF inset !important;
  box-shadow: 0 0 0 60px #FFFFFF inset !important;
}

.lg-page .lg-field.invalid input:-webkit-autofill {
  -webkit-box-shadow: 0 0 0 60px var(--red-soft) inset !important;
  box-shadow: 0 0 0 60px var(--red-soft) inset !important;
}

.lg-textarea {
  height: auto;
  min-height: 120px;
  align-items: flex-start;
  padding: 14px 13px;
}

.lg-ok {
  flex: none;
  color: var(--red);
}

.lg-eye {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--mute);
  cursor: pointer;
}

.lg-eye:hover {
  background: var(--red-soft);
  color: var(--red);
}

.lg-error {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 6px 0 0 4px;
  color: var(--red-d);
  font-size: .78rem;
  font-weight: 600;
}

.lg-error svg {
  flex: none;
  margin-top: 1px;
}

.lg-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 6px 0 0 4px;
  color: var(--red);
  font-size: .75rem;
  font-weight: 600;
}

.lg-hint svg {
  flex: none;
  margin-top: 1px;
}

/* Password strength */

.lg-strength {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 8px 0 0 4px;
}

.lg-strength .bar {
  flex: 1;
  height: 5px;
  border-radius: 99px;
  background: var(--line);
}

.lg-strength .bar.ok {
  background: var(--red);
}

.lg-strength .score {
  margin-left: 8px;
  color: var(--red-d);
  font-size: .75rem;
  font-weight: 700;
}

.lg-strength .score.hi {
  color: var(--red);
}

.lg-rules {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 12px;
  margin-top: 6px;
}

.lg-rules span {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666666;
  font-size: 11px;
}

.lg-rules span.ok {
  color: var(--ink);
}

.lg-rules svg {
  opacity: .5;
}

.lg-rules span.ok svg {
  color: var(--red);
  opacity: 1;
}

.lg-meter {
  display: flex;
  gap: 4px;
  height: 4px;
  margin: 6px 0 0 4px;
}

.lg-meter span {
  flex: 1;
  height: 4px;
  border-radius: 99px;
  background: var(--line);
}

.lg-meter span.hit {
  background: var(--red);
}

/* Notices and review */

.lg-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 14px;
  padding: 11px 13px;
  border: 1px solid var(--red-line);
  border-radius: 13px;
  background: var(--red-soft);
  color: var(--ink);
  font-size: 12px;
  line-height: 1.55;
}

.lg-notice svg {
  flex: none;
  margin-top: 1px;
  color: var(--red);
}

.lg-review {
  min-width: 0;
  margin-top: 4px;
  overflow: hidden;
  border: 1px solid var(--red-line);
  border-radius: 16px;
  background: #FFFFFF;
}

.lg-review .row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;
  padding: 11px 14px;
  border-bottom: 1px solid var(--line);
  font-size: .82rem;
}

.lg-review .row:last-child {
  border-bottom: 0;
}

.lg-review dt {
  flex: none;
  color: var(--mute);
  font-weight: 500;
}

.lg-review dd {
  flex: 0 1 auto;
  max-width: 60%;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  color: var(--ink);
  font-weight: 600;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Location */

.lg-location {
  position: relative;
}

.lg-location select,
.lg-location input {
  width: 100%;
  min-height: 54px;
  border: 1px solid var(--red-line);
  border-radius: 14px;
  background: #FFFFFF;
  color: var(--ink);
  font: 500 .95rem Inter, sans-serif;
  box-shadow: none;
}

.lg-location select {
  padding: 0 38px 0 42px;
  cursor: pointer;
}

.lg-location input {
  padding: 0 16px 0 42px;
}

.lg-location select:focus,
.lg-location input:focus {
  outline: 2px solid rgba(216, 15, 69, .12);
  border-color: var(--red);
}

.lg-location .pointer-events-none {
  border: 0 !important;
  background: transparent !important;
  color: var(--red);
  box-shadow: none !important;
}

.lg-location ul {
  margin-top: 6px;
  padding: 4px 0;
  border: 1px solid var(--red-line);
  border-radius: 14px;
  background: #FFFFFF;
}

.lg-location ul button {
  padding: 8px 14px;
  color: var(--ink);
  font-size: 13px;
}

.lg-location ul button:hover {
  background: var(--red-soft);
}

.lg-location ul button[aria-selected="true"] {
  color: var(--red);
}

.lg-location p {
  color: var(--mute);
}

/* Grids and chips */

.lg-grid,
.rn-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.lg-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.lg-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 8px 14px;
  border: 1px solid var(--red-line);
  border-radius: 999px;
  background: #FFFFFF;
  color: var(--mute);
  font: 600 .85rem Inter, sans-serif;
  cursor: pointer;
}

.lg-chip:hover,
.lg-chip.on {
  border-color: var(--red);
  background: var(--red-soft);
  color: var(--red);
}

/* Photo upload */

.lg-photo-grid {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 22px;
  margin: 6px 0 4px;
}

.lg-photo-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.lg-photo {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 0;
  border: 1px dashed var(--red-line);
  border-radius: 50%;
  background: var(--red-soft);
  color: var(--red);
  cursor: pointer;
}

.lg-photo:hover {
  border-color: var(--red);
}

.lg-photo.has {
  border-style: solid;
  border-color: var(--red);
  background: #FFFFFF;
}

.lg-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.lg-photo small {
  font-size: 10px;
  font-weight: 600;
}

.lg-photo-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 18px;
  color: var(--mute);
  font-size: 11px;
}

.lg-photo-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--red);
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 700;
}

.lg-upload {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 54px;
  padding: 0 13px;
  border: 1px solid var(--red-line);
  border-radius: 14px;
  background: #FFFFFF;
  color: var(--ink);
  font: 600 13px Inter, sans-serif;
  cursor: pointer;
}

.lg-upload:hover {
  border-color: var(--red);
}

/* Buttons */

.lg-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.lg-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 50px;
  padding: 0 26px;
  border: 1px solid var(--red-line);
  border-radius: 999px;
  background: #FFFFFF;
  color: var(--red);
  font: 700 .95rem Inter, sans-serif;
  cursor: pointer;
}

.lg-back:hover:not(:disabled) {
  border-color: var(--red);
  background: var(--red-soft);
}

.lg-back:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.lg-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex: 1;
  width: 100%;
  min-height: 52px;
  margin-top: 2px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: var(--red);
  color: #FFFFFF;
  font: 700 .95rem Inter, sans-serif;
  cursor: pointer;
}

.lg-submit:hover:not(:disabled) {
  background: var(--red-d);
}

.lg-submit:disabled {
  opacity: .65;
  cursor: wait;
}

.lg-submit > * {
  position: relative;
}

.lg-arrow {
  flex: none;
}

.lg-spin {
  flex: none;
}

/* Options and links */

.lg-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--mute);
  font-size: .84rem;
  font-weight: 500;
}

.lg-remember {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--ink);
  cursor: pointer;
}

.lg-remember input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--red);
  cursor: pointer;
}

.lg-link {
  border-radius: 3px;
  color: var(--red);
  font-weight: 700;
  text-decoration: none;
}

.lg-link:hover {
  color: var(--red-d);
  text-decoration: underline;
}

/* Footer and people */

.lg-people {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
  color: var(--mute);
  font-size: .8rem;
}

.lg-people-stack {
  display: flex;
}

.lg-people-stack i {
  width: 26px;
  height: 26px;
  margin-left: -8px;
  border: 2px solid #FFFFFF;
  border-radius: 50%;
}

.lg-people-stack i:first-child {
  margin-left: 0;
  background: var(--red-soft);
}

.lg-people-stack i:nth-child(2) {
  background: var(--red);
}

.lg-people-stack i:nth-child(3) {
  background: #F5B7C8;
}

.lg-people b {
  color: var(--ink);
}

.lg-foot {
  margin: 18px 0 0;
  color: var(--mute);
  font-size: .85rem;
  text-align: center;
}

/* Wizard steps */

.lg-wizard-steps {
  display: flex;
  align-items: center;
  width: 100%;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.lg-wizard-steps li {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 8px;
}

.lg-wizard-steps li:last-child {
  flex: none;
}

.lg-step-dot {
  display: grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  border: 1px solid var(--red-line);
  border-radius: 50%;
  background: #FFFFFF;
  color: var(--mute);
  font-size: 11px;
  font-weight: 700;
}

.lg-step-dot.done {
  border-color: var(--red);
  background: var(--red);
  color: #FFFFFF;
}

.lg-step-dot.active {
  border-color: var(--red);
  background: var(--red-soft);
  color: var(--red);
}

.lg-step-label {
  color: var(--mute);
  font-size: .68rem;
  font-weight: 700;
  letter-spacing: .04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.lg-step-label.active {
  color: var(--red);
}

.lg-step-line {
  flex: 1;
  height: 1px;
  margin: 0 8px;
  background: var(--red-line);
}

.lg-step-line.done {
  background: var(--red);
}

.lg-wizard-steps.compact .lg-step-dot {
  width: 22px;
  height: 22px;
  font-size: .64rem;
}

.lg-wizard-steps.compact .lg-step-label {
  display: none;
}

.lg-wizard-steps.compact .lg-step-line {
  margin: 0 5px;
}

/* Shared helpers */

.rn-left-body {
  max-width: 560px;
  margin-top: 32px;
}

.rn-reveal {
  opacity: 1;
  transform: none;
}

.rn-auth-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(340px, 450px);
  align-items: center;
  gap: clamp(32px, 6vw, 88px);
  width: 100%;
}

.rn-mode-tabs {
  display: flex;
  gap: 6px;
  margin-top: 18px;
}

.rn-mode-tab {
  flex: 1;
  min-height: 38px;
  padding: 0 8px;
  border: 1px solid var(--red-line);
  border-radius: 999px;
  background: #FFFFFF;
  color: var(--mute);
  font: 700 .72rem Inter, sans-serif;
  letter-spacing: .04em;
  text-transform: uppercase;
  cursor: pointer;
}

.rn-mode-tab:hover,
.rn-mode-tab.on {
  border-color: var(--red);
  background: var(--red-soft);
  color: var(--red);
}

.rn-progress {
  height: 4px;
  margin-top: 18px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--line);
}

.rn-progress span {
  display: block;
  height: 100%;
  border-radius: 99px;
  background: var(--red);
}

.rn-social {
  margin-top: 20px;
}

.lg-checks {
  display: grid;
  gap: 12px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
}

.lg-checks li {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ink);
  font-size: .92rem;
  font-weight: 500;
  line-height: 1.4;
}

.lg-checks svg {
  flex: none;
  width: 18px;
  height: 18px;
  color: var(--red);
}

/* Responsive */

@media (max-width: 1000px) {
  .lg-layout {
    grid-template-columns: minmax(0, 1fr) minmax(320px, 410px);
    gap: 28px;
    padding: 28px;
  }

  .rn-auth-shell {
    grid-template-columns: minmax(0, 1fr) minmax(320px, 410px);
    gap: 28px;
  }

  .lg-headline {
    font-size: clamp(1.9rem, 4.4vw, 2.7rem);
  }
}

@media (max-width: 760px) {
  .lg-layout {
    grid-template-columns: 1fr;
    align-content: start;
    gap: 20px;
    padding: 22px 16px 32px;
  }

  .lg-left {
    max-width: 100%;
    text-align: center;
  }

  .lg-slides-wrap {
    margin-top: 20px;
  }

  .lg-slides {
    min-height: auto;
  }

  .lg-controls {
    justify-content: center;
  }

  .lg-trust {
    justify-content: center;
  }

  .lg-mobile-intro {
    display: block;
    margin-top: 22px;
  }

  .lg-mobile-intro .lg-eyebrow {
    justify-content: center;
  }

  .lg-mobile-intro .lg-headline {
    margin-left: auto;
    margin-right: auto;
  }

  .lg-checks {
    justify-items: center;
  }

  .lg-quote {
    text-align: left;
  }

  .lg-headline {
    margin-bottom: 6px;
    font-size: clamp(1.9rem, 8vw, 2.4rem);
  }

  .lg-right {
    max-width: 450px;
    margin: 0 auto;
  }

  .lg-card {
    padding: 26px 20px 22px;
    border-radius: 22px;
  }

  .lg-title {
    font-size: 1.65rem;
  }

  .lg-logo {
    width: 46px;
    height: 46px;
  }

  .lg-logo b {
    font-size: 22px;
  }

  .lg-brand-text {
    font-size: 26px;
  }

  .lg-orb {
    width: 64px;
    height: 64px;
  }

  .lg-orb-core {
    width: 48px;
    height: 48px;
  }

  .rn-auth-shell {
    grid-template-columns: 1fr;
    gap: 22px;
  }

  .rn-auth-left {
    text-align: center;
  }

  /* Shrink hearts on mobile */
  .lg-heart-rise-1 { width: 22px; height: 22px; }
  .lg-heart-rise-2 { width: 13px; height: 13px; }
  .lg-heart-rise-3 { width: 17px; height: 17px; }
  .lg-heart-rise-4 { width: 14px; height: 14px; }
  .lg-heart-drift-1 { width: 16px; height: 16px; }
  .lg-heart-drift-2 { width: 11px; height: 11px; }
  .lg-heart-drift-3 { width: 14px; height: 14px; }
  .lg-heart-pulse-1 { width: 17px; height: 17px; }
  .lg-heart-pulse-2 { width: 14px; height: 14px; }
  .lg-heart-pulse-3 { width: 11px; height: 11px; }
  .lg-heart-spin-1 { width: 16px; height: 16px; }
  .lg-heart-spin-2 { width: 13px; height: 13px; }
  .lg-heart-bob-1 { width: 18px; height: 18px; }
  .lg-heart-bob-2 { width: 13px; height: 13px; }
  .lg-heart-bob-3 { width: 11px; height: 11px; }

  .lg-background-shape-three { display: none; }
}

@media (max-width: 560px) {
  .rn-form-grid,
  .lg-grid {
    grid-template-columns: 1fr;
  }

  .rn-mode-tabs {
    flex-wrap: wrap;
  }

  .rn-mode-tab {
    flex: 1 1 30%;
  }

  .lg-card {
    padding: 23px 17px;
  }

  .lg-controls {
    flex-wrap: wrap;
  }

  .lg-trust {
    gap: 12px;
  }
}

@media (max-width: 380px) {
  .lg-step-label {
    display: none;
  }

  .lg-options {
    flex-wrap: wrap;
  }

  .lg-grid {
    grid-template-columns: 1fr;
  }

  .lg-controls {
    gap: 10px;
  }
}
`;

/* =========================================================
   AUTH STYLES COMPONENT
========================================================= */

export function AuthStyles() {
  return <style>{AUTH_CSS}</style>;
}

/* =========================================================
   AUTH SHELL
========================================================= */

export function AuthShell({
  children,
  ariaLabel,
  showSlides = true,
  background = 'default',
}) {
  const [slide, setSlide] = useState(0);

  const currentSlide = SLIDES[slide] || SLIDES[0];
  const lastSlide = slide === SLIDES.length - 1;

  const goNext = () => {
    if (!lastSlide) {
      setSlide((current) => current + 1);
    }
  };

  return (
    <div className="lg-page">
      <AuthStyles />

      <div className="lg-bg" aria-hidden="true" />

      {background === 'login' ? (
        <SimpleLoveBackground />
      ) : (
        <LoveBackground />
      )}

      <main
        className="lg-layout"
        style={!showSlides ? { gridTemplateColumns: '1fr' } : undefined}
      >
        {showSlides && (
          <section
            className="lg-left"
            aria-label="Welcome"
          >
            <Link
              to="/"
              className="lg-brand"
              aria-label="Road.rw home"
            >
              <span className="lg-logo" aria-hidden="true">
                <b>R</b>
              </span>

              <span className="lg-brand-text">
                Road<i>.rw</i>
              </span>
            </Link>

            <div className="lg-mobile-intro">
              <p className="lg-eyebrow">
                <Sparkles size={14} aria-hidden="true" />
                Your story is waiting
              </p>

              <p className="lg-headline">
                Welcome back to <i>your story.</i>
              </p>
            </div>

            <div className="lg-slides-wrap">
              <div className="lg-slides">
                {SLIDES.map((item, index) => (
                  <article
                    key={item.id}
                    className={`lg-slide ${index === slide ? 'on' : ''}`}
                    aria-hidden={index === slide ? 'false' : 'true'}
                  >
                    <p className="lg-eyebrow">
                      <Sparkles size={14} aria-hidden="true" />
                      {item.eyebrow}
                    </p>

                    <h1 className="lg-headline">
                      {item.headline.map((line, lineIndex) => (
                        <span key={`${item.id}-${lineIndex}`}>
                          {lineIndex === item.headline.length - 1 ? (
                            <i>{line}</i>
                          ) : (
                            line
                          )}
                        </span>
                      ))}
                    </h1>

                    <p className="lg-desc">
                      {item.description}
                    </p>

                    <ul className="lg-steps">
                      {item.steps.map((step) => (
                        <li key={step}>
                          <span className="chk">
                            <Check
                              size={13}
                              strokeWidth={3}
                              aria-hidden="true"
                            />
                          </span>
                          {step}
                        </li>
                      ))}
                    </ul>

                    <p className="lg-quote">
                      “{item.quote}”
                    </p>
                  </article>
                ))}
              </div>

              <ul
                className="lg-trust"
                aria-label="Why members trust Road.rw"
              >
                {TRUST.map(({ Icon, label }) => (
                  <li key={label}>
                    <Icon size={20} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>

              <div className="lg-controls">
                <div className="lg-progress">
                  <div
                    className="lg-dots"
                    role="tablist"
                    aria-label="Welcome slides"
                  >
                    {SLIDES.map((item, index) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={index === slide}
                        aria-label={`Show slide ${index + 1} of ${SLIDES.length}`}
                        className={`lg-dot ${index === slide ? 'on' : ''}`}
                        onClick={() => setSlide(index)}
                      />
                    ))}
                  </div>

                  <span className="lg-count">
                    {slide + 1} of {SLIDES.length}
                  </span>
                </div>

                <button
                  type="button"
                  className={`lg-next ${lastSlide ? 'go' : ''}`}
                  onClick={goNext}
                >
                  <span>
                    {lastSlide
                      ? 'Sign in and begin'
                      : `Next: ${currentSlide.next}`}
                  </span>

                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        )}

        <section
          className="lg-right"
          aria-label={ariaLabel}
        >
          {children}
        </section>
      </main>
    </div>
  );
}

/* =========================================================
   AUTH CARD
========================================================= */

export function ThreeDCard({ children }) {
  return (
    <div className="lg-card-wrap">
      <div className="lg-card">
        {children}
      </div>
    </div>
  );
}