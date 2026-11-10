import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle, ArrowRight, CheckCircle2, Check, Eye, EyeOff, Globe2, Heart, LoaderCircle,
  Lock, Mail, ShieldCheck, Sparkles, Users,
} from 'lucide-react';

import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { consumeIntended } from '../utils/authRedirect';

const REMEMBER_KEY = 'roadnet_remember_email';
const SUCCESS_REDIRECT_MS = 900;
const SLIDE_INTERVAL_MS = 11000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------------------------------------------ */
/* Welcome slides: same voice as the landing About / Features pages    */
/* ------------------------------------------------------------------ */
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

const GENERIC_NAMES = new Set(['info', 'admin', 'contact', 'hello', 'mail', 'support', 'user', 'test', 'office', 'team']);
const nameFromEmail = (e) => {
  const part = ((e || '').split('@')[0] || '').split(/[._\-+\d]+/).filter(Boolean)[0] || '';
  if (part.length < 2 || GENERIC_NAMES.has(part.toLowerCase())) return '';
  return part[0].toUpperCase() + part.slice(1).toLowerCase();
};
const timeGreeting = () => {
  const hr = new Date().getHours();
  return hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
};

const HEART_PATH = 'M12 21s-7.5-4.6-9.8-9.3A5.6 5.6 0 0 1 12 6.4a5.6 5.6 0 0 1 9.8 5.3C19.5 16.4 12 21 12 21z';
const PETALS = Array.from({ length: 14 }, (_, i) => ({
  dx: (i / 13 - 0.5) * 300 + (i % 2 ? 14 : -14),
  dy: -70 - ((i * 37) % 120),
  r: (i % 2 ? 1 : -1) * (60 + i * 17),
  d: (i % 5) * 0.05,
}));

const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ------------------------------------------------------------------ */
/* Styles: the same romantic system as the landing + marketing pages   */
/* ------------------------------------------------------------------ */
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

/* Focus rings: every control gets a clear ring, but inputs are ringed by their field wrapper (see .lg-field) */
.lg-page a:focus-visible,.lg-page button:focus-visible,.lg-page summary:focus-visible{outline:3px solid var(--red);outline-offset:3px;border-radius:10px}

/* Background */
.lg-bg{position:fixed;inset:0;z-index:-3;background:radial-gradient(70% 65% at 62% 45%,#fff 0%,#fff 52%,var(--red-soft) 100%)}
.lg-bg::after{content:'';position:absolute;inset:0;background:
  radial-gradient(38% 40% at 92% 100%,rgba(216,15,69,.09),transparent 70%),
  radial-gradient(30% 30% at 8% 5%,rgba(216,15,69,.06),transparent 70%)}
.lg-canvas{position:fixed;inset:0;z-index:-2;width:100%;height:100%;pointer-events:none}
.lg-fade{position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,255,255,.95) 0%,rgba(255,255,255,.8) 32%,rgba(255,255,255,0) 62%)}

/* Layout */
.lg-layout{position:relative;z-index:1;width:min(1240px,100%);min-height:100dvh;margin:0 auto;
  padding:32px clamp(16px,4vw,48px);display:grid;
  grid-template-columns:minmax(0,1fr) minmax(340px,450px);align-items:center;gap:clamp(32px,6vw,88px)}
.lg-left{position:relative;max-width:600px;animation:lg-left .9s var(--ease) both}
@keyframes lg-left{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}

/* Hand-drawn heart that draws itself */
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
  font-size:clamp(2.2rem,4.6vw,3.6rem);color:var(--ink);text-wrap:balance}
.lg-headline span{display:block}
.lg-headline i{font-style:italic;color:var(--red)}
.lg-desc{max-width:520px;margin:0;font-size:1rem;line-height:1.7;color:#444}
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

/* Mobile-only intro (the slides are hidden on small screens) */
.lg-mobile-intro{display:none}

/* Right card */
.lg-right{display:flex;justify-content:center;width:100%;perspective:1200px;animation:lg-in .95s var(--ease) .15s both}
@keyframes lg-in{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:none}}
.lg-card{position:relative;isolation:isolate;width:100%;max-width:450px;padding:32px 30px 24px;
  border-radius:28px;color:var(--ink);background:#fff;border:1.5px solid var(--red-line);
  box-shadow:0 1px 3px rgba(0,0,0,.04),0 30px 60px -36px rgba(216,15,69,.45);
  transform:rotateX(var(--tx,0deg)) rotateY(var(--ty,0deg));
  transition:transform .3s var(--ease),box-shadow .35s var(--ease),border-color .3s;
  will-change:transform;overflow:hidden}
.lg-card:hover{box-shadow:0 24px 50px -18px rgba(216,15,69,.35),0 1px 3px rgba(0,0,0,.04)}
.lg-card::before{content:'';position:absolute;z-index:-1;inset:-100% -80%;pointer-events:none;
  background:linear-gradient(115deg,transparent 40%,rgba(216,15,69,.06) 49%,transparent 58%);
  transform:translateX(-40%) rotate(12deg);animation:lg-shine 9s ease-in-out infinite}
@keyframes lg-shine{0%,20%{transform:translateX(-40%) rotate(12deg)}60%,100%{transform:translateX(40%) rotate(12deg)}}
.lg-card::after{content:'';position:absolute;z-index:-2;inset:0;pointer-events:none;
  background:radial-gradient(280px circle at var(--gx,20%) var(--gy,0%),rgba(255,160,185,.22),transparent 62%)}
.lg-card:focus-within{border-color:var(--red)}

/* Head */
.lg-head{display:flex;align-items:center;justify-content:space-between;gap:16px}
.lg-head>div:first-child{min-width:0}
.lg-title{margin:0;font-family:var(--serif);font-weight:700;font-size:1.9rem;line-height:1.12;letter-spacing:-.02em;color:var(--ink);text-wrap:balance}
.lg-title i{font-style:italic;color:var(--red)}
.lg-sub{margin:8px 0 0;font-size:.9rem;line-height:1.6;color:var(--mute);animation:lg-fade .45s ease both}

/* Orb */
.lg-orb{position:relative;width:72px;height:72px;flex:none;display:grid;place-items:center;perspective:300px}
.lg-orb::before,.lg-orb::after{content:'';position:absolute;inset:8px;border-radius:50%;border:1.5px solid var(--red-line);animation:lg-ripple 4s ease-out infinite}
.lg-orb::after{animation-delay:2s}
.lg-orb-body{position:relative;width:100%;height:100%;display:grid;place-items:center;transform-style:preserve-3d;
  transform:rotateX(calc(var(--tx,0deg) * -3)) rotateY(calc(var(--ty,0deg) * 4));transition:transform .3s}
.lg-orb-core{position:relative;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;color:var(--red);
  background:linear-gradient(145deg,#fff,#FFE6EC);border:1.5px solid var(--red-line);
  box-shadow:0 10px 20px -8px rgba(216,15,69,.4),inset 0 2px 3px #fff;transition:background .3s,color .3s,transform .3s;transform:translateZ(24px)}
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

/* Form */
.lg-form{display:grid;gap:16px;margin-top:20px}
.lg-label{display:block;margin:0 0 6px 3px;font-size:.72rem;font-weight:800;color:var(--ink);letter-spacing:.06em;text-transform:uppercase}

/* ONE visible box per input: the wrapper draws the border / focus ring, the input itself is fully reset */
.lg-field{position:relative;display:flex;align-items:center;gap:11px;height:54px;padding:0 13px;
  border-radius:16px;background:#fff;border:1.5px solid var(--red-line);
  transition:border-color .25s,box-shadow .3s,background .25s,transform .2s}
.lg-field:hover{border-color:var(--red)}
.lg-field:focus-within{border-color:var(--red);box-shadow:0 0 0 4px rgba(216,15,69,.14);transform:translateY(-1px)}
.lg-field.invalid{border-color:var(--red);background:var(--red-soft);animation:lg-shake .35s}
@keyframes lg-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.lg-field-icon{width:18px;height:18px;flex:none;color:var(--mute);transition:color .25s,transform .3s var(--ease)}
.lg-field:focus-within .lg-field-icon{color:var(--red);transform:rotate(-6deg) scale(1.1)}

.lg-page .lg-field input,
.lg-page .lg-field input:hover,
.lg-page .lg-field input:focus,
.lg-page .lg-field input:focus-visible,
.lg-page .lg-field input:active{
  -webkit-appearance:none;appearance:none;display:block;flex:1 1 auto;width:100%;min-width:0;height:100%;margin:0;padding:0;
  border:0 !important;border-radius:0 !important;outline:0 !important;box-shadow:none !important;
  background:transparent !important;color:var(--ink);
  font:500 .95rem Inter,sans-serif;letter-spacing:.01em}
.lg-page .lg-field input::placeholder{color:#9a9a9a;opacity:1}
.lg-page .lg-field input:disabled{opacity:.6;cursor:not-allowed}
.lg-page .lg-field input::-ms-reveal,.lg-page .lg-field input::-ms-clear{display:none}
/* Browser autofill must not paint a second box inside the field */
.lg-page .lg-field input:-webkit-autofill,
.lg-page .lg-field input:-webkit-autofill:hover,
.lg-page .lg-field input:-webkit-autofill:focus{
  -webkit-text-fill-color:var(--ink);caret-color:var(--ink);
  -webkit-box-shadow:0 0 0 60px #fff inset !important;box-shadow:0 0 0 60px #fff inset !important;
  transition:background-color 99999s ease 0s}
.lg-page .lg-field.invalid input:-webkit-autofill{-webkit-box-shadow:0 0 0 60px var(--red-soft) inset !important;box-shadow:0 0 0 60px var(--red-soft) inset !important}

.lg-ok{flex:none;color:var(--red);animation:lg-pop-in .35s cubic-bezier(.2,1.4,.4,1) both}
@keyframes lg-pop-in{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
.lg-eye{display:grid;place-items:center;width:34px;height:34px;flex:none;border:0;border-radius:50%;
  background:transparent;color:var(--mute);cursor:pointer;transition:background .2s,color .2s}
.lg-eye:hover{background:var(--red-soft);color:var(--red)}
.lg-error{display:flex;align-items:flex-start;gap:6px;margin:6px 0 0 4px;font-size:.78rem;font-weight:600;color:var(--red-d);animation:lg-fade .2s ease both}
.lg-error svg{flex:none;margin-top:1px}

/* Options */
.lg-options{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:.84rem;font-weight:500;color:var(--mute)}
.lg-remember{display:inline-flex;align-items:center;gap:8px;cursor:pointer;color:var(--ink)}
.lg-remember input{width:16px;height:16px;margin:0;accent-color:var(--red);cursor:pointer}
.lg-link{color:var(--red);font-weight:700;text-decoration:none;border-radius:3px;transition:color .2s}
.lg-link:hover{color:var(--red-d);text-decoration:underline;text-underline-offset:3px}

/* Submit */
.lg-submit{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;
  min-height:52px;margin-top:2px;border:0;border-radius:999px;overflow:hidden;color:#fff;cursor:pointer;
  font:700 .95rem Inter,sans-serif;background:linear-gradient(135deg,#E0123F,var(--red-d));
  box-shadow:var(--sh);transition:transform .2s var(--ease),box-shadow .3s,filter .3s}
.lg-submit::before{content:'';position:absolute;top:-70%;left:-35%;width:25%;height:240%;background:rgba(255,255,255,.35);
  transform:rotate(24deg);transition:transform .7s;pointer-events:none}
.lg-submit:hover:not(:disabled){transform:translateY(-2px);box-shadow:var(--sh-h);filter:brightness(1.03)}
.lg-submit:hover:not(:disabled)::before{transform:translateX(520%) rotate(24deg)}
.lg-submit:active:not(:disabled){transform:scale(.985)}
.lg-submit:disabled{cursor:wait;opacity:.85}
.lg-submit>*{position:relative;z-index:1}
.lg-arrow{transition:transform .2s}
.lg-submit:hover:not(:disabled) .lg-arrow{transform:translateX(4px)}
.lg-spin{animation:lg-spin 1s linear infinite}
@keyframes lg-spin{to{transform:rotate(360deg)}}

/* Divider + create account */
.lg-or{display:flex;align-items:center;gap:12px;margin:18px 0 12px;font-size:.72rem;font-weight:800;
  letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
.lg-or::before,.lg-or::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--red-line),transparent)}
.lg-create{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border-radius:999px;
  border:2px solid var(--red-line);background:#fff;color:var(--red);font:700 .9rem Inter,sans-serif;text-decoration:none;
  transition:background .2s,color .2s,border-color .2s,transform .2s}
.lg-create:hover{background:var(--red);border-color:var(--red);color:#fff;transform:translateY(-1px)}
.lg-create svg{transition:transform .2s}
.lg-create:hover svg{transform:translateX(3px)}

/* Assurances + people */
.lg-badges{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:16px 0 0;padding:0;list-style:none}
.lg-badges li{padding:4px 11px;border-radius:999px;border:1px solid var(--red-line);background:#fff;
  font-size:.7rem;font-weight:700;color:var(--red-d)}
.lg-people{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:16px;padding-top:14px;
  border-top:1px solid var(--line);font-size:.8rem;color:var(--mute)}
.lg-people-stack{display:flex}
.lg-people-stack i{width:26px;height:26px;margin-left:-8px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.08)}
.lg-people-stack i:first-child{margin-left:0;background:linear-gradient(135deg,var(--red-soft),var(--red))}
.lg-people-stack i:nth-child(2){background:linear-gradient(135deg,var(--red),var(--red-d))}
.lg-people-stack i:nth-child(3){background:linear-gradient(135deg,#fff,var(--red-soft))}
.lg-people b{color:var(--ink)}

/* Success petals */
.lg-petals{position:absolute;left:50%;top:70%;width:0;height:0;pointer-events:none;z-index:3}
.lg-petals i{position:absolute;left:-5px;top:-8px;width:10px;height:16px;border-radius:80% 0 80% 0;
  background:var(--red);opacity:0;animation:lg-petal 1.6s cubic-bezier(.2,.7,.3,1) var(--bd) both}
.lg-petals i:nth-child(4n){background:var(--ink)}
@keyframes lg-petal{0%{opacity:0;transform:translate(0,0) rotate(0) scale(.4)}15%{opacity:.85}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1)}}

/* Responsive */
@media (max-width:1000px){.lg-layout{grid-template-columns:minmax(0,1fr) minmax(320px,410px);gap:28px;padding:28px}.lg-heartline{display:none}}
@media (max-width:760px){
  .lg-layout{grid-template-columns:1fr;gap:20px;padding:22px 16px 32px;align-content:start}
  .lg-left{text-align:center;max-width:100%}
  .lg-slides,.lg-controls,.lg-fade,.lg-trust,.lg-heartline{display:none}
  .lg-mobile-intro{display:block;margin-top:22px}
  .lg-mobile-intro .lg-eyebrow{justify-content:center}
  .lg-mobile-intro .lg-headline{font-size:clamp(1.9rem,8vw,2.4rem);margin-bottom:6px}
  .lg-right{max-width:450px;margin:0 auto}
  .lg-card{padding:26px 20px 22px;border-radius:24px}
  .lg-title{font-size:1.65rem}
  .lg-logo{width:46px;height:46px}.lg-logo b{font-size:22px}.lg-brand-text{font-size:26px}
}
@media (max-width:380px){.lg-options{flex-wrap:wrap}}

@media (prefers-reduced-motion:reduce){
  .lg-page *,.lg-page *::before,.lg-page *::after{
    animation-duration:.001ms !important;animation-iteration-count:1 !important;
    transition-duration:.001ms !important;transition-delay:0s !important;
  }
  .lg-reveal{opacity:1}
  .lg-heartline path{stroke-dashoffset:0}
}
`;

/* ------------------------------------------------------------------ */
/* Hooks + small components                                           */
/* ------------------------------------------------------------------ */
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

/* Floating hearts + soft parallax */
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

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */
export default function Login() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const mobile = useMedia('(max-width: 760px)');
  const finePointer = useMedia('(hover: hover) and (pointer: fine)');

  const emailRef = useRef(null);
  const submittingRef = useRef(false);
  const redirectTimer = useRef(null);
  const mountedRef = useRef(true);

  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const [email, setEmail] = useState(() => { try { return localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; } });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => { try { return Boolean(localStorage.getItem(REMEMBER_KEY)); } catch { return false; } });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const greetName = useMemo(() => nameFromEmail(email), [email]);
  const greeting = useMemo(timeGreeting, []);
  const emailValid = EMAIL_RE.test(email.trim());
  const busy = status === 'loading' || status === 'success';
  const autoplay = !reduced && !mobile && !paused;
  const lastSlide = slide === SLIDES.length - 1;
  const goNext = () => { if (lastSlide) emailRef.current?.focus(); else setSlide((n) => n + 1); };
  const orbState = status === 'error' ? 'error' : status === 'success' ? 'success' : (email || password) ? 'typing' : '';
  const sub = status === 'success' ? 'You are in. Taking you to your feed.'
    : status === 'error' ? 'No worries, it happens to all of us.'
    : emailValid ? 'Good to see you again. Your people are waiting.'
    : 'Your people are waiting for you.';

  useEffect(() => {
    document.title = 'Sign in | Road.rw';
    mountedRef.current = true;
    return () => { mountedRef.current = false; window.clearTimeout(redirectTimer.current); };
  }, []);

  useEffect(() => { if (!email && finePointer) emailRef.current?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!autoplay) return undefined;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [autoplay, slide]);

  const motionOn = !reduced && finePointer;
  const onTilt = (e) => {
    if (!motionOn) return;
    const el = e.currentTarget.querySelector('.lg-card');
    if (!el) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--tx', `${(-y * 4).toFixed(2)}deg`);
    el.style.setProperty('--ty', `${(x * 5).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(0)}%`);
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const onTiltLeave = (e) => {
    const el = e.currentTarget.querySelector('.lg-card');
    if (!el) return;
    el.style.setProperty('--tx', '0deg');
    el.style.setProperty('--ty', '0deg');
  };

  const clearFieldError = useCallback((field) => {
    setErrors((cur) => { if (!cur[field]) return cur; const next = { ...cur }; delete next[field]; return next; });
  }, []);

  const validate = () => {
    const next = {};
    const e = email.trim();
    if (!e) next.email = 'Please enter your email address.';
    else if (!EMAIL_RE.test(e)) next.email = 'Please enter a valid email address.';
    if (!password) next.password = 'Please enter your password.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || busy) return;
    submittingRef.current = true;
    setMessage('');

    if (!validate()) {
      setStatus('error');
      setMessage('Please check the highlighted fields.');
      submittingRef.current = false;
      return;
    }

    setStatus('loading');
    try {
      const response = await api.post('/auth/login', { identifier: email.trim(), password });
      const token = response.data?.token || response.data?.accessToken;
      try {
        if (token) localStorage.setItem('roadnet_token', token);
        if (response.data?.user) localStorage.setItem('roadnet_user', JSON.stringify(response.data.user));
        if (remember) localStorage.setItem(REMEMBER_KEY, email.trim());
        else localStorage.removeItem(REMEMBER_KEY);
      } catch { /* storage unavailable, continue */ }

      await refreshUser();
      if (!mountedRef.current) return;

      setStatus('success');
      setMessage(`Welcome back${greetName ? `, ${greetName}` : ''}! Taking you to Road.rwâ€¦`);
      const destination = consumeIntended() || '/discover';
      redirectTimer.current = window.setTimeout(() => navigate(destination, { replace: true }), SUCCESS_REDIRECT_MS);
    } catch (error) {
      if (!mountedRef.current) return;
      setStatus('error');
      const code = error?.response?.status;
      const serverMessage = typeof error?.response?.data?.message === 'string' ? error.response.data.message : null;
      setMessage(
        code === 401 || code === 403
          ? 'Your email or password is incorrect. Please try again.'
          : serverMessage || 'We could not connect to Road.rw. Please try again.',
      );
      submittingRef.current = false;
    }
  };

  return (
    <div className="lg-page" style={{ '--iv': `${SLIDE_INTERVAL_MS}ms`, '--ps': autoplay ? 'running' : 'paused' }}>
      <style>{CSS}</style>

      <div className="lg-bg" aria-hidden="true" />
      <LoveBackground reduced={reduced} mobile={mobile} finePointer={finePointer} />
      <div className="lg-fade" aria-hidden="true" />

      <main className="lg-layout">
        <section className="lg-left" aria-label="Welcome">
          <svg className="lg-heartline" viewBox="0 0 140 110" aria-hidden="true">
            <path pathLength="1" d="M70 90 C28 62 10 42 10 26 C10 12 22 4 36 4 C50 4 62 12 70 26 C78 12 90 4 104 4 C118 4 130 12 130 26 C130 42 112 62 70 90 Z" />
            <path pathLength="1" d="M2 104 C30 92 52 106 70 90 C90 72 118 86 138 80" />
          </svg>

          <Link to="/" className="lg-brand" aria-label="Road.rw home">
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
                  <p className="lg-quote lg-reveal" style={{ '--i': 4 }}>â€œ{s.quote}â€</p>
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
                <span>{lastSlide ? 'Sign in and begin' : `Next: ${SLIDES[slide].next}`}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section className="lg-right" aria-label="Login form" onPointerMove={onTilt} onPointerLeave={onTiltLeave}>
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
                  {greetName ? <>{greeting}, <i>{greetName}</i></> : <>Welcome <i>back</i></>}
                </h2>
                <p className="lg-sub" key={sub}>{sub}</p>
              </div>
              <div className={`lg-orb ${orbState}`} aria-hidden="true">
                <div className="lg-orb-body">
                  <span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span>
                </div>
              </div>
            </header>

            {message && (
              <div
                role={status === 'error' ? 'alert' : 'status'}
                aria-live={status === 'error' ? 'assertive' : 'polite'}
                className={`lg-status ${status === 'error' ? 'error' : status === 'success' ? 'success' : ''}`}
              >
                {status === 'error' && <AlertCircle size={16} aria-hidden="true" />}
                {status === 'success' && <CheckCircle2 size={16} aria-hidden="true" />}
                <span>{message}</span>
              </div>
            )}

            <form className="lg-form" onSubmit={handleSubmit} noValidate aria-busy={busy ? 'true' : undefined}>
              <LoginField
                id="login-email" label="Email address" icon={Mail} ref={emailRef}
                type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
                placeholder="you@example.com" value={email} disabled={busy}
                error={errors.email}
                right={emailValid ? <CheckCircle2 className="lg-ok" size={18} aria-hidden="true" /> : null}
                onChange={(e) => { setEmail(e.target.value); clearFieldError('email'); }}
              />

              <LoginField
                id="login-password" label="Password" icon={Lock}
                type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password"
                autoCapitalize="none" spellCheck={false} enterKeyHint="go"
                placeholder="Enter your password" value={password} disabled={busy}
                error={errors.password}
                onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
                right={(
                  <button type="button" className="lg-eye"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword} aria-controls="login-password"
                    onClick={() => setShowPassword((v) => !v)}>
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                )}
              />

              <div className="lg-options">
                <label className="lg-remember">
                  <input type="checkbox" checked={remember} disabled={busy} onChange={(e) => setRemember(e.target.checked)} />
                  <span>Remember me</span>
                </label>
                <Link to="/forgot-password" className="lg-link">Forgot password?</Link>
              </div>

              <button type="submit" disabled={busy} className="lg-submit" aria-busy={status === 'loading' ? 'true' : undefined}>
                {status === 'loading' && <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Signing inâ€¦</span></>}
                {status === 'success' && <><CheckCircle2 size={18} aria-hidden="true" /><span>Signed in</span></>}
                {(status === 'idle' || status === 'error') && <><span>Sign in and continue</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
              </button>
            </form>

            <div className="lg-or" aria-hidden="true">New to ROAD?</div>
            <Link to="/register" className="lg-create">Create your free account <ArrowRight size={16} aria-hidden="true" /></Link>

            <ul className="lg-badges" aria-label="Our promises">
              <li>18+ only</li>
              <li>Verified profiles</li>
              <li>Consent first</li>
            </ul>

            <div className="lg-people">
              <span className="lg-people-stack" aria-hidden="true"><i /><i /><i /></span>
              <span><b>120K+</b> members across 48 countries</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
