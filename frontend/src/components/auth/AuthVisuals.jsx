import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff, Globe2, ShieldCheck, Sparkles, Users } from 'lucide-react';

export function useMedia(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    setMatches(mql.matches);
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else mql.addListener(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange);
      else mql.removeListener(onChange);
    };
  }, [query]);
  return matches;
}

export const HEART_PATH = 'M12 21s-7.5-4.6-9.8-9.3A5.6 5.6 0 0 1 12 6.4a5.6 5.6 0 0 1 9.8 5.3C19.5 16.4 12 21 12 21z';
export const WORDS = ['Loving', 'Dating', 'Friendship', 'Experience', 'Romance'];
export const BUBBLES = [];
export const PETALS = [];
export const GENERIC_NAMES = new Set(['info', 'admin', 'contact', 'hello', 'mail', 'support', 'user', 'test', 'office', 'team']);
export const nameFromEmail = (email) => {
  const part = ((email || '').split('@')[0] || '').split(/[._\-+\d]+/).filter(Boolean)[0] || '';
  if (part.length < 2 || GENERIC_NAMES.has(part.toLowerCase())) return '';
  return part[0].toUpperCase() + part.slice(1).toLowerCase();
};
export const timeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};
export const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};
export const buildHeart = () => new Float32Array(0);

export function FloatingHearts() { return null; }
export function LoveBackground() { return <AuthAmbientBackground />; }
export function SimpleLoveBackground() { return <AuthAmbientBackground />; }

export function AuthAmbientBackground() {
  return (
    <div className="au-bg" aria-hidden="true">
      <div className="au-grid-glow" />
      <div className="au-orb one" />
      <div className="au-orb two" />
      <div className="au-orb three" />
      <div className="au-aurora" />
    </div>
  );
}

export const TRUST = [
  { Icon: ShieldCheck, label: 'Safe & Secure' },
  { Icon: Users, label: 'Real People' },
  { Icon: Globe2, label: 'Across Rwanda' },
];

const AUTH_IMAGES = [
  '/assets/images/roadnet-hero-bg.jpeg',
  '/assets/images/global-hearts-connection.png',
  '/assets/images/1.png',
  '/assets/images/2.png',
  '/assets/images/3.png',
  '/assets/images/4.png',
  '/assets/images/5.png',
];

export const SLIDES = [
  {
    id: 'start',
    eyebrow: 'Your story is waiting',
    headline: ['Someone is hoping', 'you will say hello.'],
    description: 'Every meaningful connection begins with one brave message. Yours can begin today, and you are more ready than you think.',
    steps: ['Sign in and pick up where you left off', 'Send one honest hello', 'Let the conversation find its own pace'],
    quote: 'One small hello can change your whole year.',
    image: AUTH_IMAGES[0],
  },
  {
    id: 'real',
    eyebrow: 'Be yourself, fully',
    headline: ['Be yourself.', 'The right people', 'will lean in.'],
    description: 'You do not need a perfect profile or a clever opener. People remember warmth, honesty and a good laugh.',
    steps: ['Say what you actually care about', 'Ask something you are curious about', 'Celebrate the small wins'],
    quote: 'The right people never ask you to shrink.',
    image: AUTH_IMAGES[1],
  },
  {
    id: 'grow',
    eyebrow: 'Small steps, real progress',
    headline: ['Every conversation', 'makes you braver.'],
    description: 'Confidence is built one chat at a time. Some will fade, some will surprise you, and each one shows you what you are looking for.',
    steps: ['Show up for ten minutes today', 'Reply to the message you have been putting off', 'Notice what makes you smile'],
    quote: 'Showing up is the hardest part, and you are already here.',
    image: AUTH_IMAGES[2],
  },
  {
    id: 'home',
    eyebrow: 'A place to land',
    headline: ['Every road feels shorter', 'when you walk it together.'],
    description: 'Whether you are starting over or starting fresh, there is a place here for the person you are becoming.',
    steps: ['Sign in on the right', 'Say hello to someone new', 'Come back tomorrow and see who replied'],
    quote: 'Home is not a place. It is the people who welcome you.',
    image: AUTH_IMAGES[3],
  },
];

export const AUTH_CSS = '';
export function AuthStyles() { return null; }

export function AuthVisualPanel({ slides = SLIDES, active = 0, onPick }) {
  const current = slides[active] || slides[0];
  const ref = useRef(null);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (reduced) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--mx', x.toFixed(3));
      el.style.setProperty('--my', y.toFixed(3));
    };
    const onLeave = () => {
      el.style.setProperty('--mx', '0');
      el.style.setProperty('--my', '0');
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  const floatImages = [
    slides[(active + 1) % slides.length]?.image || AUTH_IMAGES[4],
    slides[(active + 2) % slides.length]?.image || AUTH_IMAGES[5],
  ];

  return (
    <aside ref={ref} className="au-visual" aria-label="Welcome to ROAD.NET">
      <div className="au-visual-media" aria-hidden="true">
        {slides.map((s, i) => (
          <img key={s.id || i} src={s.image || AUTH_IMAGES[i % AUTH_IMAGES.length]} alt="" className={`au-visual-img ${i === active ? 'on' : ''}`} loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
        <div className="au-visual-scrim" />
        <div className="au-visual-curve" />
      </div>

      <div className="au-float-stack" aria-hidden="true">
        <figure className="au-float-card one"><img src={floatImages[0]} alt="" loading="lazy" /></figure>
        <figure className="au-float-card two"><img src={floatImages[1]} alt="" loading="lazy" /></figure>
        <div className="au-float-badge"><ShieldCheck size={14} /> Verified & trusted</div>
      </div>

      <div className="au-visual-content">
        <Link to="/" className="au-brand" aria-label="ROAD.NET home">
          <span className="au-brand-mark"><b>R</b></span>
          <span className="au-brand-word">ROAD<span>.NET</span></span>
        </Link>

        <div className="au-visual-copy au-enter" key={current?.id || active}>
          <p className="au-kicker"><Sparkles size={13} aria-hidden="true" /> {current?.eyebrow || 'Welcome'}</p>
          <h1 className="au-hero-title">
            {(current?.headline || []).map((line, i) => (
              <span key={i} style={{ display: 'block' }}>{i === (current.headline.length - 1) ? <em>{line}</em> : line}</span>
            ))}
          </h1>
          <p className="au-hero-desc">{current?.description}</p>
          {Array.isArray(current?.steps) && current.steps.length > 0 && (
            <ul className="au-points">
              {current.steps.map((s) => (
                <li key={s}><span className="au-point-icon"><Check size={12} strokeWidth={3} /></span><span>{s}</span></li>
              ))}
            </ul>
          )}
          {current?.quote && <blockquote className="au-quote">"{current.quote}"</blockquote>}
          <ul className="au-trust" aria-label="Why people trust ROAD.NET">
            {TRUST.map(({ Icon, label }) => (
              <li key={label}><Icon size={14} aria-hidden="true" /> {label}</li>
            ))}
          </ul>
          {slides.length > 1 && (
            <div className="au-visual-dots" aria-label="Story highlights">
              {slides.map((s, i) => (
                <button key={s.id || i} type="button" className={`au-visual-dot ${i === active ? 'on' : ''}`} onClick={() => onPick?.(i)} aria-label={`Show highlight ${i + 1}`} aria-current={i === active ? 'true' : undefined} />
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export function AuthShell({
  children,
  ariaLabel = 'Authentication',
  background = 'default',
  slides = SLIDES,
  single = false,
  visual,
}) {
  const [active, setActive] = useState(0);
  const effectiveSlides = useMemo(() => (slides && slides.length ? slides : SLIDES), [slides]);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (single || effectiveSlides.length <= 1 || reduced) return undefined;
    const t = setInterval(() => setActive((i) => (i + 1) % effectiveSlides.length), 7000);
    return () => clearInterval(t);
  }, [effectiveSlides.length, single, reduced]);

  const mobileSlide = effectiveSlides[active] || effectiveSlides[0];

  return (
    <div className={`au-page ${background || ''}`.trim()} role="main" aria-label={ariaLabel}>
      <AuthAmbientBackground />
      <main className={`au-shell ${single ? 'single' : ''}`}>
        {!single && (visual || <AuthVisualPanel slides={effectiveSlides} active={active} onPick={setActive} />)}
        <section className="au-form-wrap">
          <div className="au-card au-enter">
            <div className="au-card-shine" aria-hidden="true" />
            {!single && mobileSlide && (
              <div className="au-mobile-visual" aria-hidden="true">
                <img src={mobileSlide.image || AUTH_IMAGES[0]} alt="" />
                <div className="au-mobile-visual-copy">
                  <p style={{ margin: 0, fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 700, opacity: .9 }}>{mobileSlide.eyebrow}</p>
                  <h3>{Array.isArray(mobileSlide.headline) ? mobileSlide.headline[0] : mobileSlide.headline}</h3>
                </div>
              </div>
            )}
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}

export function ThreeDCard({ children, className = '', ...props }) {
  return <div className={className} {...props}>{children}</div>;
}

export const LoginField = forwardRef(function LoginField(
  { id, label, icon: Icon, error, right, type = 'text', ...props },
  ref
) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const actualType = isPassword ? (show ? 'text' : 'password') : type;
  const autoRight = isPassword ? (
    <button type="button" className="lg-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} aria-controls={id} disabled={props.disabled} tabIndex={-1}>

      {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
    </button>
  ) : right;

  return (
    <div className="lg-field-group">
      {label && <label className="lg-label" htmlFor={id}>{label}</label>}
      <div className={`lg-field ${error ? 'invalid' : ''}`}>
        {Icon && <Icon className="lg-field-icon" aria-hidden="true" />}
        <input
          ref={ref}
          id={id}
          type={actualType}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        />
        {autoRight}
      </div>
      {error && (
        <p id={`${id}-error`} className="lg-error" role="alert">
          <AlertCircle size={14} aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
});
