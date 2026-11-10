// frontend/src/pages/Register.jsx
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  AlertCircle, ArrowRight, CheckCircle2, Check, Eye, EyeOff, Globe2, Heart,
  Lock, Mail, ShieldCheck, Sparkles, User as UserIcon, Users
} from 'lucide-react';

import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  intendedDestination, rememberIntended, sanitizeReturnTo,
} from '../utils/authRedirect';
import {
  USERNAME_RE, EMAIL_RE, PASSWORD_RULES, passwordStrength,
  validateUsername, validateEmail, validatePassword,
} from '../utils/validation';

const SUCCESS_REDIRECT_MS = 900;
const SLIDE_INTERVAL_MS = 11000;

const STEPS = [
  { key: 'account', label: 'Account', title: 'Create your account', subtitle: 'Choose a username and add your email – one profile, every kind of connection.' },
  { key: 'password', label: 'Password', title: 'Choose a password', subtitle: 'A strong password keeps your conversations safe.' },
  { key: 'personal', label: 'Personal Info', title: 'Personal information', subtitle: 'Tell us a little about yourself to complete your profile.' },
];

const SLIDES = [
  {
    id: 'start',
    eyebrow: 'Your story is waiting',
    headline: ['Someone is hoping', 'you will say hello.'],
    description: 'Every meaningful connection began with one brave message. Yours can begin today. Pick up where you left off and let the conversation find its own pace.',
    steps: ['Sign in and pick up where you left off', 'Send one honest hello', 'Come back tomorrow and see who replied'],
    quote: 'One small hello can change your whole year.',
    next: 'why being yourself works',
  },
  {
    id: 'real',
    eyebrow: 'Be yourself, fully',
    headline: ['Be yourself.', 'The right people', 'will lean in.'],
    description: 'You do not need a perfect profile or a clever opener. People remember warmth, honesty and a good laugh.',
    steps: ['Say what you actually care about', 'Ask something you are curious about', 'Celebrate the small wins'],
    quote: 'The right people never ask you to shrink.',
    next: 'what happens when you keep going',
  },
  {
    id: 'grow',
    eyebrow: 'Small steps, real progress',
    headline: ['Every conversation', 'makes you braver.'],
    description: 'Confidence is built one chat at a time. Some will fade, some will surprise you, and each one shows you what you are looking for.',
    steps: ['Show up for ten minutes today', 'Reply to the message you have been putting off', 'Notice what makes you smile'],
    quote: 'Showing up is the hardest part, and you are already here.',
    next: 'where this road leads',
  },
  {
    id: 'home',
    eyebrow: 'A place to land',
    headline: ['Every road feels shorter', 'when you walk it together.'],
    description: 'Whether you are starting over or starting fresh, there is a place here for the person you are becoming.',
    steps: ['Sign in on the right', 'Say hello to someone new', 'Come back tomorrow and see who replied'],
    quote: 'Home is not a place. It is the people who welcome you.',
    next: 'sign in',
  },
];

const TRUST = [
  { Icon: ShieldCheck, label: 'Safe & Secure' },
  { Icon: Users, label: 'Real People' },
  { Icon: Globe2, label: 'Across Rwanda' },
];

const PETALS = Array.from({ length: 14 }, (_, i) => ({
  dx: (i / 13 - 0.5) * 300 + (i % 2 ? 14 : -14),
  dy: -70 - ((i * 37) % 120),
  r: (i % 2 ? 1 : -1) * (60 + i * 17),
  d: (i % 5) * 0.05,
}));

const HEART_PATH = 'M12 21s-7.5-4.6-9.8-9.3A5.6 5.6 0 0 1 12 6.4a5.6 5.6 0 0 1 9.8 5.3C19.5 16.4 12 21 12 21z';

const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,800&family=Inter:wght@400;500;600;700;800&display=swap');

.lg-page{
  --red:#D80F45; --red-d:#B8002F; --red-soft:#FFF0F4; --red-line:#F6C4D1;
  --ink:#111; --mute:#555; --line:#EDEDED; --white:#fff;
  --serif:Georgia,'Times New Roman',serif;
  --ease:cubic-bezier(.2,.8,.2,1);
  --sh:0 12px 28px -10px rgba(216,15,69,.55);
  --sh-h:0 24px 46px -16px rgba(216,15,69,.4);
  position:relative; isolation:isolate; min-height:100dvh; overflow:hidden;
  background:var(--white); color:var(--ink);
  font-family:'Inter','Plus Jakarta Sans',system-ui,sans-serif;
  -webkit-font-smoothing:antialiased; line-height:1.6;
}
.lg-page *,.lg-page *::before,.lg-page *::after{box-sizing:border-box}
.lg-page a:focus-visible,.lg-page button:focus-visible,.lg-page summary:focus-visible{outline:3px solid var(--red);outline-offset:3px;border-radius:10px}

/* Background - Warmer and more emotional */
.lg-bg{position:fixed;inset:0;z-index:-3;background:radial-gradient(70% 65% at 62% 45%,#fff 0%,#fff 52%,var(--red-soft) 100%)}
.lg-bg::after{content:'';position:absolute;inset:0;background:
  radial-gradient(38% 40% at 92% 100%,rgba(216,15,69,.12),transparent 70%),
  radial-gradient(30% 30% at 8% 5%,rgba(216,15,69,.08),transparent 70%)}
.lg-canvas{position:fixed;inset:0;z-index:-2;width:100%;height:100%;pointer-events:none}
.lg-fade{position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,255,255,.95) 0%,rgba(255,255,255,.8) 32%,rgba(255,255,255,0) 62%)}

/* Layout */
.lg-layout{position:relative;z-index:1;width:min(1400px,100%);min-height:100dvh;margin:0 auto;
  padding:32px clamp(16px,4vw,48px);display:grid;
  grid-template-columns:1.2fr minmax(380px,460px);align-items:center;gap:clamp(16px,3vw,40px)}
.lg-left{position:relative;max-width:700px;animation:lg-left .9s var(--ease) both}
@keyframes lg-left{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}

/* Hand-drawn heart */
.lg-heartline{position:absolute;right:-6px;top:84px;width:130px;height:104px;pointer-events:none;opacity:.9}
.lg-heartline path{fill:none;stroke:var(--red);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;
  stroke-dasharray:1;stroke-dashoffset:1;animation:lg-draw 2.8s .5s cubic-bezier(.3,.6,.2,1) forwards}
.lg-heartline path:nth-child(2){animation-delay:1.1s}
@keyframes lg-draw{to{stroke-dashoffset:0}}

/* Brand */
.lg-brand{display:inline-flex;align-items:center;gap:14px;color:var(--ink);text-decoration:none}
.lg-logo{position:relative;width:54px;height:54px;display:grid;place-items:center;flex:none;border-radius:50%;
  background:var(--red-soft);color:var(--red);border:1.5px solid var(--red-line);transition:transform .3s var(--ease)}
.lg-brand:hover .lg-logo{transform:scale(1.06) rotate(-4deg)}
.lg-logo::before{content:'';position:absolute;inset:-6px;border-radius:50%;border:1.5px solid var(--red-line);
  opacity:0;animation:lg-pulse-ring 3.2s ease-out infinite}
@keyframes lg-pulse-ring{0%{opacity:.5;transform:scale(.85)}70%,100%{opacity:0;transform:scale(1.35)}}
.lg-logo b{font:700 26px/1 Fraunces,Georgia,serif;color:var(--red)}
.lg-brand-text{font:700 30px/1 Fraunces,Georgia,serif;letter-spacing:-.02em;color:var(--ink)}
.lg-brand-text i{font-style:normal;color:var(--red);border-bottom:3px solid var(--red)}

/* Slides */
.lg-slides{display:grid;margin-top:40px}
.lg-slide{grid-area:1/1;opacity:0;visibility:hidden;transition:opacity .6s ease,visibility 0s .6s;pointer-events:none}
.lg-slide.on{opacity:1;visibility:visible;transition:opacity .6s ease;pointer-events:auto}
.lg-reveal{opacity:0}
.lg-slide.on .lg-reveal{animation:lg-rise .9s var(--ease) both;animation-delay:calc(var(--i) * .13s + .15s)}
@keyframes lg-rise{from{opacity:0;transform:translateY(18px);filter:blur(5px)}to{opacity:1;transform:none;filter:none}}

.lg-eyebrow{display:inline-flex;align-items:center;gap:8px;margin:0 0 16px;color:var(--red);
  font-size:.72rem;font-weight:800;letter-spacing:.18em;text-transform:uppercase}
.lg-eyebrow::after{content:'';display:block;width:40px;height:1px;background:rgba(216,15,69,.6)}
.lg-eyebrow svg{flex:none}
.lg-headline{margin:0 0 18px;font-family:var(--serif);font-weight:700;line-height:1.05;letter-spacing:-.028em;
  font-size:clamp(2.2rem,4vw,3.6rem);color:var(--ink);text-wrap:balance}
.lg-headline span{display:block}
.lg-headline i{font-style:italic;color:var(--red)}
.lg-desc{max-width:600px;margin:0;font-size:1rem;line-height:1.7;color:#444}
.lg-steps{list-style:none;margin:22px 0 0;padding:0;display:grid;gap:11px}
.lg-steps li{display:flex;align-items:center;gap:10px;font-size:.92rem;font-weight:600;line-height:1.4;color:var(--ink)}
.lg-steps .chk{display:grid;place-items:center;width:24px;height:24px;flex:none;border-radius:50%;
  background:linear-gradient(145deg,#fff,#FFE6EC);color:var(--red);border:1.5px solid var(--red-line);
  box-shadow:0 6px 12px -6px rgba(216,15,69,.4);transition:transform .3s var(--ease)}
.lg-steps li:hover .chk{transform:scale(1.14) rotate(-6deg)}
.lg-quote{margin:24px 0 0;padding-left:14px;border-left:3px solid var(--red);
  font:italic 500 1.08rem/1.5 var(--serif);color:var(--ink)}

/* Trust row */
.lg-trust{display:flex;flex-wrap:wrap;align-items:center;gap:8px 0;margin:26px 0 0;padding:0;list-style:none;
  font-size:.78rem;font-weight:600;color:#333}
.lg-trust li{display:flex;align-items:center;gap:8px}
.lg-trust li+li{margin-left:16px;padding-left:16px;border-left:1px solid #F0C9D3}
.lg-trust svg{color:var(--red)}

/* Progress + Next */
.lg-controls{display:grid;justify-items:start;gap:18px;margin-top:24px}
.lg-progress{display:flex;align-items:center;gap:14px}
.lg-dots{display:flex;align-items:center;gap:8px}
.lg-dot{position:relative;width:36px;height:5px;padding:0;border:0;border-radius:99px;background:rgba(0,0,0,.1);cursor:pointer;overflow:hidden;transition:background .3s,width .3s}
.lg-dot:hover{background:rgba(216,15,69,.35)}
.lg-dot.on{width:56px;background:rgba(216,15,69,.15)}
.lg-dot.on::after{content:'';position:absolute;inset:0;background:var(--red);transform-origin:left;animation:lg-fill var(--iv) linear both;animation-play-state:var(--ps,running)}
@keyframes lg-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.lg-count{font-size:.8rem;font-weight:600;color:var(--mute);font-variant-numeric:tabular-nums}
.lg-next{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:10px;padding:12px 22px;border-radius:999px;
  border:2px solid var(--red-line);background:#fff;color:var(--red);font:700 .85rem Inter,sans-serif;text-align:left;cursor:pointer;
  transition:background .2s,color .2s,border-color .2s,transform .2s}
.lg-next svg{flex:none;transition:transform .2s}
.lg-next:hover{background:var(--red);border-color:var(--red);color:#fff;transform:translateY(-1px)}
.lg-next:hover svg{transform:translateX(3px)}
.lg-next.go{background:linear-gradient(135deg,var(--red),var(--red-d));border-color:transparent;color:#fff;box-shadow:var(--sh)}

/* Mobile-only intro */
.lg-mobile-intro{display:none}

/* Right card - Emotional Glow */
.lg-right{display:flex;justify-content:center;width:100%;perspective:1200px;animation:lg-in .95s var(--ease) .15s both}
@keyframes lg-in{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:none}}
.lg-card{position:relative;isolation:isolate;width:100%;max-width:460px;padding:36px 34px 28px;
  border-radius:28px;color:var(--ink);background:#fff;border:1.5px solid var(--red-line);
  box-shadow:0 1px 3px rgba(0,0,0,.04),0 30px 60px -36px rgba(216,15,69,.45);
  transition:transform .3s var(--ease),box-shadow .35s var(--ease),border-color .3s;overflow:hidden}
.lg-card::before{content:'';position:absolute;z-index:-1;inset:-100% -80%;pointer-events:none;
  background:linear-gradient(115deg,transparent 40%,rgba(216,15,69,.06) 49%,transparent 58%);
  transform:translateX(-40%) rotate(12deg);animation:lg-shine 9s ease-in-out infinite}
@keyframes lg-shine{0%,20%{transform:translateX(-40%) rotate(12deg)}60%,100%{transform:translateX(40%) rotate(12deg)}}
.lg-card:focus-within{border-color:var(--red); box-shadow:0 0 0 6px rgba(216,15,69,.08), 0 30px 60px -36px rgba(216,15,69,.45);}

/* Head */
.lg-head{display:flex;align-items:center;justify-content:space-between;gap:16px}
.lg-head>div:first-child{min-width:0}
.lg-title{margin:0;font-family:var(--serif);font-weight:700;font-size:2rem;line-height:1.12;letter-spacing:-.02em;color:var(--ink);text-wrap:balance}
.lg-title i{font-style:italic;color:var(--red)}
.lg-sub{margin:8px 0 0;font-size:.95rem;line-height:1.6;color:var(--mute);animation:lg-fade .45s ease both}

/* Orb - Heartbeat */
.lg-orb{position:relative;width:72px;height:72px;flex:none;display:grid;place-items:center;perspective:300px}
.lg-orb::before,.lg-orb::after{content:'';position:absolute;inset:8px;border-radius:50%;border:1.5px solid var(--red-line);animation:lg-ripple 4s ease-out infinite}
.lg-orb::after{animation-delay:2s}
.lg-orb-body{position:relative;width:100%;height:100%;display:grid;place-items:center;transform-style:preserve-3d;transition:transform .3s}
.lg-orb-core{position:relative;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;color:var(--red);
  background:linear-gradient(145deg,#fff,#FFE6EC);border:1.5px solid var(--red-line);
  box-shadow:0 10px 20px -8px rgba(216,15,69,.4),inset 0 2px 3px #fff;transition:background .3s,color .3s,transform .3s}
.lg-orb-core svg{width:24px;height:24px;animation:lg-lubdub 2.4s ease-in-out infinite}
@keyframes lg-ripple{from{transform:scale(1);opacity:.6}to{transform:scale(1.8);opacity:0}}
@keyframes lg-lubdub{0%,60%,100%{scale:1}10%{scale:1.14}20%{scale:1}30%{scale:1.09}}
.lg-orb.typing .lg-orb-core svg{animation-duration:1.5s}
.lg-orb.error::before,.lg-orb.error::after{animation:none;opacity:0}
.lg-orb.error .lg-orb-core{color:var(--mute);background:var(--line);border-color:var(--line);animation:lg-nudge .5s ease}
@keyframes lg-nudge{25%{translate:-5px 0}75%{translate:5px 0}}
.lg-orb.success .lg-orb-core{background:var(--red);color:#fff;border-color:var(--red);animation:lg-success .6s var(--ease)}
@keyframes lg-success{0%{scale:1}40%{scale:1.14}100%{scale:1}}

/* Status */
.lg-status{display:flex;align-items:flex-start;gap:9px;margin-top:16px;padding:11px 13px;border-radius:13px;
  font-size:.85rem;line-height:1.5;animation:lg-fade .3s ease both;border:1.5px solid}
.lg-status svg{flex:none;margin-top:2px}
.lg-status.error{background:var(--red-soft);border-color:var(--red-line);color:var(--red-d)}
.lg-status.success{background:var(--red-soft);border-color:var(--red-line);color:var(--ink)}
.lg-status.success svg{color:var(--red)}
@keyframes lg-fade{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}

/* Fields */
.lg-form{display:grid;gap:16px;margin-top:20px;min-width:0}
.lg-label{display:block;margin:0 0 6px 3px;font-size:.72rem;font-weight:800;color:var(--ink);letter-spacing:.06em;text-transform:uppercase}
.lg-field{position:relative;display:flex;align-items:center;gap:11px;height:56px;padding:0 14px;
  border-radius:16px;background:#fff;border:1.5px solid var(--red-line);
  transition:border-color .25s,box-shadow .3s,background .25s,transform .2s}
.lg-field:hover{border-color:var(--red)}
.lg-field:focus-within{border-color:var(--red);box-shadow:0 0 0 4px rgba(216,15,69,.14);transform:translateY(-1px)}
.lg-field.invalid{border-color:var(--red);background:var(--red-soft);animation:lg-shake .35s}
@keyframes lg-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.lg-field-icon{width:18px;height:18px;flex:none;color:var(--mute);transition:color .25s,transform .3s var(--ease)}
.lg-field:focus-within .lg-field-icon{color:var(--red);transform:rotate(-6deg) scale(1.1)}

.lg-field input {
  -webkit-appearance:none;appearance:none;display:block;flex:1 1 auto;width:100%;min-width:0;height:100%;margin:0;padding:0;
  border:0 !important;border-radius:0 !important;outline:0 !important;box-shadow:none !important;
  background:transparent !important;color:var(--ink);
  font:500 1rem Inter,sans-serif;letter-spacing:.01em}
.lg-field input::placeholder{color:#9a9a9a;opacity:1}
.lg-field input:disabled{opacity:.6;cursor:not-allowed}

/* Error */
.lg-error{display:flex;align-items:flex-start;gap:6px;margin:6px 0 0 4px;font-size:.78rem;font-weight:600;color:var(--red-d);animation:lg-fade .2s ease both}
.lg-error svg{flex:none;margin-top:1px}

/* Password strength meter */
.lg-strength{display:flex;align-items:center;gap:4px;margin:8px 0 0 4px}
.lg-strength .bar{flex:1;height:4px;border-radius:99px;background:var(--line);transition:background .3s}
.lg-strength .bar.ok{background:var(--red)}
.lg-strength .score{margin-left:8px;font-size:.75rem;font-weight:700;color:var(--red-d)}
.lg-strength .score.hi{color:var(--red)}

/* Rules */
.lg-rules{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin-top:6px}
.lg-rules span{display:flex;align-items:center;gap:6px;font-size:11px;color:#666}
.lg-rules span.ok{color:var(--ink)}
.lg-rules span.ok svg{opacity:1;color:var(--red)}
.lg-rules svg{opacity:.35}

/* Hint */
.lg-hint{margin:6px 0 0 4px;font-size:.78rem;font-weight:600;color:var(--red);display:flex;align-items:center;gap:6px}
.lg-hint svg{flex:none;margin-top:1px}

/* Link */
.lg-link{color:var(--red);font-weight:700;text-decoration:none;border-radius:3px;transition:color .2s}
.lg-link:hover{color:var(--red-d);text-decoration:underline;text-underline-offset:3px}

/* Submit */
.lg-submit{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;
  min-height:56px;margin-top:4px;border:0;border-radius:999px;overflow:hidden;color:#fff;cursor:pointer;
  font:700 1rem Inter,sans-serif;background:linear-gradient(135deg,#E0123F,var(--red-d));
  box-shadow:var(--sh);transition:transform .2s var(--ease),box-shadow .3s,filter .3s}
.lg-submit::before{content:'';position:absolute;top:-70%;left:-35%;width:25%;height:240%;background:rgba(255,255,255,.35);
  transform:rotate(24deg);transition:transform .7s;pointer-events:none}
.lg-submit:hover:not(:disabled){transform:translateY(-2px);box-shadow:var(--sh-h);filter:brightness(1.03)}
.lg-submit:hover:not(:disabled)::before{transform:translateX(520%) rotate(24deg)}
.lg-submit:active:not(:disabled){transform:scale(.985)}
.lg-submit:disabled{cursor:wait;opacity:.85}
.lg-submit>*{position:relative;z-index:1}

/* Back */
.lg-back{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:56px;padding:0 26px;
  border-radius:999px;border:1.5px solid var(--red-line);background:#fff;color:var(--red);
  font:700 1rem Inter,sans-serif;cursor:pointer;transition:background .2s,border-color .2s}
.lg-back:hover:not(:disabled){background:var(--red-soft);border-color:var(--red)}
.lg-back:disabled{opacity:.5;cursor:not-allowed}

/* Step progress */
.lg-wizard-steps{display:flex;align-items:center;margin:16px 0 0;padding:0;list-style:none;width:100%}
.lg-wizard-steps li{display:flex;align-items:center;flex:1;min-width:0;gap:8px}
.lg-wizard-steps li:last-child{flex:none}
.lg-step-dot{display:grid;place-items:center;width:28px;height:28px;flex:none;border-radius:50%;
  border:1.5px solid var(--red-line);background:#fff;color:var(--mute);font-size:12px;font-weight:700}
.lg-step-dot.done{background:var(--red);border-color:var(--red);color:#fff}
.lg-step-dot.active{border-color:var(--red);background:var(--red-soft);color:var(--red)}
.lg-step-label{font-size:.72rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--mute);white-space:nowrap}
.lg-step-label.active{color:var(--red)}
.lg-step-line{flex:1;height:1.5px;margin:0 8px;background:var(--red-line)}
.lg-step-line.done{background:var(--red)}

/* Review */
.lg-review{border:1.5px solid var(--red-line);border-radius:16px;background:#fff;min-width:0}
.lg-review .row{border-bottom:1px solid var(--line);padding:12px 16px;display:flex;justify-content:space-between;gap:16px;min-width:0}
.lg-review .row:last-child{border-bottom:0}
.lg-review dt{color:var(--mute);font-weight:500;margin:0;flex:none}
.lg-review dd{margin:0;color:var(--ink);font-weight:600;max-width:60%;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:0 1 auto}

/* Notice */
.lg-notice{display:flex;align-items:flex-start;gap:8px;margin-top:14px;padding:11px 13px;border-radius:13px;
  font-size:12px;line-height:1.55;background:var(--red-soft);border:1.5px solid var(--red-line);color:var(--ink)}
.lg-notice svg{flex:none;margin-top:1px;color:var(--red)}

/* Eye */
.lg-eye{display:grid;place-items:center;width:34px;height:34px;flex:none;border:0;border-radius:50%;
  background:transparent;color:var(--mute);cursor:pointer;transition:background .2s,color .2s}
.lg-eye:hover{background:var(--red-soft);color:var(--red)}

/* Ok badge */
.lg-ok{flex:none;color:var(--red);animation:lg-pop-in .35s cubic-bezier(.2,1.4,.4,1) both}
@keyframes lg-pop-in{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}

/* People + footer */
.lg-people{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:20px;padding-top:18px;
  border-top:1px solid var(--line);font-size:.85rem;color:var(--mute)}
.lg-people-stack{display:flex}
.lg-people-stack i{width:28px;height:28px;margin-left:-8px;border-radius:50%;border:2px solid #fff;
  box-shadow:0 2px 6px rgba(0,0,0,.08);background:var(--red-soft)}
.lg-foot{margin:18px 0 0;text-align:center;font-size:.9rem;color:var(--mute)}

/* Success petals */
.lg-petals{position:absolute;left:50%;top:70%;width:0;height:0;pointer-events:none;z-index:3}
.lg-petals i{position:absolute;left:-5px;top:-8px;width:10px;height:16px;border-radius:80% 0 80% 0;
  background:var(--red);opacity:0;animation:lg-petal 1.6s cubic-bezier(.2,.7,.3,1) var(--bd) both}
.lg-petals i:nth-child(4n){background:var(--ink)}
@keyframes lg-petal{0%{opacity:0;transform:translate(0,0) rotate(0) scale(.4)}15%{opacity:.85}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1)}}

/* Responsive */
@media (max-width:1100px){
  .lg-layout{grid-template-columns:1fr minmax(360px,420px);gap:20px}
}
@media (max-width:980px){
  .lg-layout{grid-template-columns:1fr;gap:22px;padding:40px 24px;align-content:center}
  .lg-left{text-align:center;max-width:100%;margin:0 auto}
  .lg-slides,.lg-controls,.lg-fade,.lg-trust,.lg-heartline{display:none}
  .lg-mobile-intro{display:block;margin-top:22px}
  .lg-mobile-intro .lg-eyebrow{justify-content:center}
  .lg-mobile-intro .lg-headline{font-size:clamp(1.9rem,8vw,2.4rem);margin-bottom:6px}
  .lg-quote{text-align:left}
  .lg-headline{font-size:clamp(2.2rem,8vw,3rem)}
  .lg-right{justify-content:center;max-width:480px;margin:0 auto}
  .lg-card{padding:32px 28px 24px;border-radius:24px}
  .lg-title{font-size:1.8rem}
  .lg-logo{width:46px;height:46px}.lg-logo b{font-size:22px}.lg-brand-text{font-size:26px}
}

@media (prefers-reduced-motion:reduce){
  .lg-page *,.lg-page *::before,.lg-page *::after{
    animation-duration:.001ms !important;animation-iteration-count:1 !important;
    transition-duration:.001ms !important;transition-delay:0s !important;
  }
  .lg-reveal{opacity:1}
  .lg-field.invalid{animation:none}
}
`;

function useMedia(query) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const onChange = (e) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

const LoginField = forwardRef(function LoginField({ id, label, icon: Icon, error, right, ...props }, ref) {
  return (
    <div>
      <label className="lg-label" htmlFor={id}>{label}</label>
      <div className={`lg-field ${error ? 'invalid' : ''}`}>
        <Icon className="lg-field-icon" aria-hidden="true" />
        <input ref={ref} id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
        {right}
      </div>
      {error && (
        <p id={`${id}-error`} className="lg-error" role="alert">
          <AlertCircle size={14} aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
});

function LoveBackground({ reduced, mobile, finePointer }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    const heartPath = new Path2D(HEART_PATH);
    const rand = rng(11);
    const floaters = Array.from({ length: mobile ? 7 : 15 }, () => ({
      x: rand(), sp: 0.00003 + rand() * 0.00004, ph: rand(), size: 14 + rand() * 30,
      d: 0.4 + rand() * 0.6, tint: rand(), spin: rand() * 6.28, flip: 0.0006 + rand() * 0.0008,
    }));

    let w = 0, h = 0, dpr = 1, raf = 0, running = false, last = 0, mx = 0, cmx = 0;

    const size = () => {
      w = window.innerWidth; h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paint = (t) => {
      ctx.clearRect(0, 0, w, h);
      cmx += (mx - cmx) * 0.05;
      floaters.forEach((f) => {
        const prog = (t * f.sp + f.ph) % 1;
        const y = h + 60 - prog * (h + 120);
        const x = f.x * w + Math.sin(t * 0.0004 + f.ph * 6.28) * 28 * f.d + cmx * 30 * f.d;
        const c = Math.cos(t * f.flip + f.ph * 6.28);
        const sc = f.size / 24;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(t * 0.0005 + f.spin) * 0.32);
        ctx.scale(sc * (Math.abs(c) < 0.18 ? 0.18 * (c < 0 ? -1 : 1) : c), sc);
        ctx.translate(-12, -12);
        ctx.globalAlpha = (0.10 + 0.22 * f.d) * Math.min(1, prog * 6, (1 - prog) * 6);
        ctx.fillStyle = f.tint < 0.8 ? (c < 0 ? '#B8002F' : '#D80F45') : '#F6A4BA';
        ctx.fill(heartPath);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    };

    const frame = (now) => {
      if (!running) return;
      if (now - last > 33) { paint(now); last = now; }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (running || reduced) return; running = true; raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const onVis = () => (document.hidden ? stop() : start());
    const onResize = () => { size(); paint(3000); };
    const onMove = (e) => { mx = (e.clientX / w - 0.5) * 2; };

    size();
    paint(3000);
    if (!reduced) {
      start();
      document.addEventListener('visibilitychange', onVis);
      if (finePointer) window.addEventListener('pointermove', onMove, { passive: true });
    }
    window.addEventListener('resize', onResize);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
    };
  }, [reduced, mobile, finePointer]);

  return <canvas ref={ref} className="lg-canvas" aria-hidden="true" />;
}

function useDebouncedCheck(value, pattern, endpoint) {
  const [state, setState] = useState({ status: 'idle', message: '' });
  const timer = useRef(null);
  const seq = useRef(0);

  useEffect(() => {
    const v = (value || '').trim();
    clearTimeout(timer.current);
    if (!v || !pattern.test(v)) { setState({ status: 'idle', message: '' }); return undefined; }
    setState((s) => (s.status === 'checking' ? s : { status: 'checking', message: '' }));
    timer.current = setTimeout(async () => {
      const id = ++seq.current;
      try {
        const { data } = await api.get(endpoint, { params: { [endpoint.includes('username') ? 'username' : 'email']: v } });
        if (seq.current !== id) return;
        setState(data.available ? { status: 'ok', message: 'Available' } : { status: 'taken', message: 'Already taken - choose another' });
      } catch {
        if (seq.current === id) setState({ status: 'idle', message: '' });
      }
    }, 500);
    return () => clearTimeout(timer.current);
  }, [value, endpoint, pattern]);

  return state;
}

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const toast = useToast();
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const mobile = useMedia('(max-width: 760px)');
  const finePointer = useMedia('(hover: hover) and (pointer: fine)');

  const submittingRef = useRef(false);
  const mountedRef = useRef(true);
  const redirectTimer = useRef(null);

  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    bio: '',
  });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const busy = status === 'loading' || status === 'success';
  const autoplay = !reduced && !mobile && !paused;
  const lastSlide = slide === SLIDES.length - 1;

  const usernameCheck = useDebouncedCheck(form.username, USERNAME_RE, '/auth/check-username');
  const emailCheck = useDebouncedCheck(form.email, EMAIL_RE, '/auth/check-email');
  const strength = passwordStrength(form.password);
  const emailValid = EMAIL_RE.test(form.email.trim());

  const goNext = () => { if (!lastSlide) setSlide((n) => n + 1); };

  const orbState =
    status === 'error' ? 'error'
    : status === 'success' ? 'success'
    : (form.username || form.email || form.password) ? 'typing'
    : '';

  const sub =
    status === 'success' ? 'You are in. Let us verify your email so we can welcome you properly.'
    : status === 'error' ? 'Almost there - one detail needs another look.'
    : step === 0 ? (emailValid ? 'Great, that email looks right. Now a strong password.' : 'Your people are waiting. This is where it starts.')
    : step === 1 ? 'Strong passwords protect the conversations you will have here.'
    : 'One last look, then you are on the road.';

  useEffect(() => {
    document.title = 'Create account | Road.rw';
    mountedRef.current = true;
    return () => { mountedRef.current = false; window.clearTimeout(redirectTimer.current); };
  }, []);

  useEffect(() => {
    if (!autoplay) return undefined;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [autoplay, slide]);

  const update = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }, []);

  const clearFieldError = useCallback((field) => {
    setErrors((cur) => {
      if (!cur[field]) return cur;
      const next = { ...cur }; delete next[field]; return next;
    });
  }, []);

  const validateStep = (index) => {
    const e = {};
    if (index === 0) {
      const uq = validateUsername(form.username);
      if (!uq.valid) e.username = uq.message;
      else if (usernameCheck.status === 'taken') e.username = usernameCheck.message;
      const eq = validateEmail(form.email);
      if (!eq.valid) e.email = eq.message;
      else if (emailCheck.status === 'taken') e.email = emailCheck.message;
    }
    if (index === 1) {
      const pq = validatePassword(form.password);
      if (!pq.valid) e.password = pq.message;
      if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords do not match';
    }
    if (index === 2) {
      const nameRe = /^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F' -]{1,49}$/;
      const first = form.firstName.trim();
      const last = form.lastName.trim();
      if (!first) e.firstName = 'First name is required';
      else if (!nameRe.test(first)) e.firstName = 'Enter a valid first name';
      if (!last) e.lastName = 'Last name is required';
      else if (!nameRe.test(last)) e.lastName = 'Enter a valid last name';
    }
    return e;
  };

  const next = () => {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length) {
      setStatus('error'); setMessage('Please check the highlighted fields.'); return;
    }
    setMessage(''); setStatus('idle');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    setErrors({}); setMessage(''); setStatus('idle');
    setStep((s) => Math.max(s - 1, 0));
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (submittingRef.current || busy) return;

    if (step !== STEPS.length - 1) {
      next();
      return;
    }

    submittingRef.current = true;
    setMessage('');

    const step0 = validateStep(0);
    const step1 = validateStep(1);
    const step2 = validateStep(2);
    const e = { ...step0, ...step1, ...step2 };
    setErrors(e);
    if (Object.keys(e).length) {
      setStep(Object.keys(step0).length ? 0 : Object.keys(step1).length ? 1 : 2);
      setStatus('error'); setMessage('Please check the highlighted fields.');
      submittingRef.current = false;
      return;
    }

    setStatus('loading');
    try {
      const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
      const { data } = await api.post('/auth/register', {
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        displayName,
        bio: form.bio.trim() || undefined,
        accountType: 'INDIVIDUAL',
      });
      if (!mountedRef.current) return;

      login(data);
      toast.success('Welcome to ROAD.rw!', { title: 'Account created' });
      rememberIntended(
        sanitizeReturnTo(searchParams.get('redirect')) || intendedDestination(location.state)
      );

      setStatus('success');
      setMessage('Account created! Sending you to verify your email...');
      redirectTimer.current = window.setTimeout(() => {
        navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}&sent=1`);
      }, SUCCESS_REDIRECT_MS);
    } catch (err) {
      if (!mountedRef.current) return;
      setStatus('error');
      setMessage(err?.message || 'Could not create your account. Please try again.');
      submittingRef.current = false;
    }
  };

  const isLast = step === STEPS.length - 1;

  return (
    <div className="lg-page" style={{ '--iv': `${SLIDE_INTERVAL_MS}ms`, '--ps': autoplay ? 'running' : 'paused' }}>
      <style>{CSS}</style>
      <div className="lg-bg" aria-hidden="true" />
      <LoveBackground reduced={reduced} mobile={mobile} finePointer={finePointer} />
      <div className="lg-fade" aria-hidden="true" />

      <main className="lg-layout">
        <section className="lg-left" aria-label="Create account">
          <svg className="lg-heartline" viewBox="0 0 140 110" aria-hidden="true">
            <path pathLength="1" d="M70 90 C28 62 10 42 10 26 C10 12 22 4 36 4 C50 4 62 12 70 26 C78 12 90 4 104 4 C118 4 130 12 130 26 C130 42 112 62 70 90 Z" />
            <path pathLength="1" d="M2 104 C30 92 52 106 70 90 C90 72 118 86 138 80" />
          </svg>

          <Link to="/" className="lg-brand" aria-label="ROAD.rw home">
            <span className="lg-logo" aria-hidden="true"><b>R</b></span>
            <span className="lg-brand-text">Road<i>.rw</i></span>
          </Link>

          <div className="lg-mobile-intro">
            <p className="lg-eyebrow"><Sparkles size={14} aria-hidden="true" />Your story is waiting</p>
            <p className="lg-headline" role="presentation">Welcome back to <i>your story.</i></p>
          </div>

          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}
          >
            <div className="lg-slides">
              {SLIDES.map((s, i) => (
                <article key={s.id} className={`lg-slide ${i === slide ? 'on' : ''}`} aria-hidden={i === slide ? 'false' : 'true'}>
                  <p className="lg-eyebrow lg-reveal" style={{ '--i': 0 }}><Sparkles size={14} aria-hidden="true" />{s.eyebrow}</p>
                  <h1 className="lg-headline lg-reveal" style={{ '--i': 1 }}>
                    {s.headline.map((line, k) => (
                      <span key={line}>{k === s.headline.length - 1 ? <i>{line}</i> : line}</span>
                    ))}
                  </h1>
                  <p className="lg-desc lg-reveal" style={{ '--i': 2 }}>{s.description}</p>
                  <ul className="lg-steps lg-reveal" style={{ '--i': 3 }}>
                    {s.steps.map((st) => (
                      <li key={st}><span className="chk"><Check size={13} strokeWidth={3} aria-hidden="true" /></span>{st}</li>
                    ))}
                  </ul>
                  <p className="lg-quote lg-reveal" style={{ '--i': 4 }}>"{s.quote}"</p>
                </article>
              ))}
            </div>

            <ul className="lg-trust" aria-label="Why members trust Road.rw">
              {TRUST.map(({ Icon, label }) => (
                <li key={label}><Icon size={20} aria-hidden="true" /> {label}</li>
              ))}
            </ul>

            <div className="lg-controls">
              <div className="lg-progress">
                <div className="lg-dots" role="tablist" aria-label="Welcome slides">
                  {SLIDES.map((s, i) => (
                    <button
                      key={s.id} type="button" role="tab" aria-selected={i === slide}
                      aria-label={`Show slide ${i + 1} of ${SLIDES.length}`}
                      className={`lg-dot ${i === slide ? 'on' : ''}`}
                      onClick={() => setSlide(i)}
                    />
                  ))}
                </div>
                <span className="lg-count">{slide + 1} of {SLIDES.length}</span>
              </div>
              <button type="button" className={`lg-next ${lastSlide ? 'go' : ''}`} onClick={goNext}>
                <span>{lastSlide ? 'Create account' : `Next: ${SLIDES[slide].next}`}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section className="lg-right" aria-label="Registration form">
          <div className="lg-card">
            {status === 'success' && (
              <div className="lg-petals" aria-hidden="true">
                {PETALS.map((pt, i) => (
                  <i key={i} style={{ '--dx': `${pt.dx}px`, '--dy': `${pt.dy}px`, '--r': `${pt.r}deg`, '--bd': `${pt.d}s` }} />
                ))}
              </div>
            )}

            <header className="lg-head">
              <div>
                <h2 className="lg-title">
                  {status === 'success' ? 'Welcome to ROAD' : STEPS[step].title}
                </h2>
                <p className="lg-sub" key={sub}>{sub}</p>
              </div>
              <div className={`lg-orb ${orbState}`} aria-hidden="true">
                <div className="lg-orb-body">
                  <span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span>
                </div>
              </div>
            </header>

            <div className="lg-wizard-steps">
              {STEPS.map((s, i) => (
                <li key={s.key}>
                  <span className={`lg-step-dot ${i < step ? 'done' : i === step ? 'active' : ''}`}>
                    {i < step ? '✓' : i + 1}
                  </span>
                  <span className={`lg-step-label ${i === step ? 'active' : ''}`}>{s.label}</span>
                  {i < STEPS.length - 1 && <span className={`lg-step-line ${i < step ? 'done' : ''}`} />}
                </li>
              ))}
            </div>

            {message && (
              <div className={`lg-status ${status}`}>
                <span>{message}</span>
              </div>
            )}

            <form className="lg-form" onSubmit={submit} noValidate aria-busy={busy ? 'true' : undefined}>
              {step === 0 && (
                <>
                  <LoginField
                    id="reg-username" label="Username" icon={UserIcon}
                    name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                    placeholder="Choose a username" value={form.username} disabled={busy}
                    error={errors.username}
                    onChange={(ev) => { update(ev); clearFieldError('username'); }}
                    right={usernameCheck.status === 'ok' && !errors.username ? <CheckCircle2 className="lg-ok" size={18} /> : null}
                  />
                  {usernameCheck.status === 'ok' && !errors.username && (
                    <p className="lg-hint" style={{ marginTop: -8 }}><Check size={12} /> Username available</p>
                  )}

                  <LoginField
                    id="reg-email" label="Email address" icon={Mail}
                    type="email" name="email" autoComplete="email" inputMode="email"
                    autoCapitalize="none" spellCheck={false} placeholder="you@example.com"
                    value={form.email} disabled={busy} error={errors.email}
                    onChange={(ev) => { update(ev); clearFieldError('email'); }}
                    right={emailCheck.status === 'ok' && !errors.email ? <CheckCircle2 className="lg-ok" size={18} /> : null}
                  />
                  {emailCheck.status === 'ok' && !errors.email && (
                    <p className="lg-hint" style={{ marginTop: -8 }}><Check size={12} /> Email available</p>
                  )}
                </>
              )}

              {step === 1 && (
                <>
                  <LoginField
                    id="reg-password" label="Password" icon={Lock}
                    type={showPassword ? 'text' : 'password'} name="password" autoComplete="new-password"
                    placeholder="At least 8 characters" value={form.password} disabled={busy}
                    error={errors.password}
                    onChange={(ev) => { update(ev); clearFieldError('password'); if (errors.confirmPassword) clearFieldError('confirmPassword'); }}
                    right={(
                      <button
                        type="button" className="lg-eye" onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword} aria-controls="reg-password" disabled={busy}
                      >
                        {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    )}
                  />

                  <div className="lg-strength" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => <span key={i} className={`bar ${i < strength ? 'ok' : ''}`} />)}
                    <span className={`score ${strength >= 3 ? 'hi' : ''}`}>
                      {['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][strength]}
                    </span>
                  </div>

                  <div className="lg-rules">
                    {PASSWORD_RULES.map((rule) => {
                      const ok = rule.check(form.password);
                      return (
                        <span key={rule.label} className={ok ? 'ok' : ''}>
                          {ok ? <Check size={12} aria-hidden="true" /> : <span style={{ width: 12 }} aria-hidden="true" />}
                          {rule.label}
                        </span>
                      );
                    })}
                  </div>

                  <LoginField
                    id="reg-confirmPassword" label="Confirm password" icon={Lock}
                    type={showConfirm ? 'text' : 'password'} name="confirmPassword" autoComplete="new-password"
                    placeholder="Repeat your password" value={form.confirmPassword} disabled={busy}
                    error={errors.confirmPassword}
                    onChange={(ev) => { update(ev); clearFieldError('confirmPassword'); }}
                    right={(
                      <button
                        type="button" className="lg-eye" onClick={() => setShowConfirm((s) => !s)}
                        aria-label={showConfirm ? 'Hide password' : 'Show password'}
                        aria-pressed={showConfirm} aria-controls="reg-confirmPassword" disabled={busy}
                      >
                        {showConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    )}
                  />
                </>
              )}

              {step === 2 && (
                <>
                  <LoginField
                    id="reg-firstName" label="First Name" icon={UserIcon}
                    name="firstName" autoComplete="given-name" placeholder="Your first name"
                    value={form.firstName} disabled={busy} error={errors.firstName}
                    onChange={(ev) => { update(ev); clearFieldError('firstName'); }}
                  />
                  <LoginField
                    id="reg-lastName" label="Last Name" icon={UserIcon}
                    name="lastName" autoComplete="family-name" placeholder="Your last name"
                    value={form.lastName} disabled={busy} error={errors.lastName}
                    onChange={(ev) => { update(ev); clearFieldError('lastName'); }}
                  />
                  <div>
                    <label className="lg-label" htmlFor="reg-bio">Short Bio</label>
                    <div className="lg-field" style={{ height: 'auto', padding: '12px 14px' }}>
                      <textarea
                        id="reg-bio"
                        name="bio"
                        placeholder="Tell us a little about yourself..."
                        value={form.bio}
                        disabled={busy}
                        onChange={(ev) => update(ev)}
                        rows={3}
                        className="w-full bg-transparent border-0 outline-none resize-none text-sm"
                        style={{ font: '500 1rem Inter, sans-serif' }}
                      />
                    </div>
                  </div>

                  <div className="lg-review" style={{ marginTop: 12 }}>
                    <div className="row"><dt>Username</dt><dd>{form.username}</dd></div>
                    <div className="row"><dt>Email</dt><dd>{form.email}</dd></div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                {step > 0 && (
                  <button type="button" className="lg-back" onClick={back} disabled={busy}>
                    Back
                  </button>
                )}
                {!isLast ? (
                  <button type="button" className="lg-submit" onClick={next} disabled={busy}>
                    Continue
                  </button>
                ) : (
                  <button type="submit" className="lg-submit" disabled={busy}>
                    Create my account
                  </button>
                )}
              </div>
            </form>

            <div className="lg-people">
              <span className="lg-people-stack" aria-hidden="true"><i /><i /><i /></span>
              <span>Real people. Real conversations.</span>
            </div>

            <p className="lg-foot">
              Already registered? <Link to="/login" className="lg-link">Log in</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}