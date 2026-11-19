import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Pause, Play, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { AuthAmbientBackground, useMedia } from './AuthVisuals';

const SLIDE_MS = 6500;
const FALLBACK_IMAGE = '/assets/images/1529156069898-49953e39b3ac.jpg';

function photo(id, width = 1200) {
  return {
    src: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=86`,
    fallback: `/assets/images/${id}.jpg`,
  };
}

function StoryImage({ image, alt = '', priority = false, className = '' }) {
  const source = typeof image === 'string' ? image : image?.src;
  const fallback = (typeof image === 'object' && image?.fallback) || FALLBACK_IMAGE;
  const [current, setCurrent] = useState(source || fallback);

  useEffect(() => {
    setCurrent(source || fallback);
  }, [source, fallback]);

  return (
    <img
      className={className}
      src={current}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => {
        if (current !== fallback) setCurrent(fallback);
      }}
    />
  );
}

function RoadMark() {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M24 3.5C15.4 3.5 8.5 10.4 8.5 19c0 11.2 15.5 25.5 15.5 25.5S39.5 30.2 39.5 19C39.5 10.4 32.6 3.5 24 3.5Z"
        fill="#D80F45"
      />
      <path
        d="M24 28s-8-5.1-8-10.7a4.9 4.9 0 0 1 8-3.8 4.9 4.9 0 0 1 8 3.8C32 22.9 24 28 24 28Z"
        fill="white"
      />
    </svg>
  );
}

export function LoginVisualPanel({
  slides = [],
  gallery = [],
  active: activeProp,
  autoPlay = true,
  showControls = true,
}) {
  const [active, setActive] = useState(activeProp ?? 0);
  const [paused, setPaused] = useState(false);
  const stageRef = useRef(null);
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const count = slides.length;
  const current = slides[active] || slides[0];

  useEffect(() => {
    if (activeProp === undefined) return;
    setActive(activeProp);
  }, [activeProp]);

  useEffect(() => {
    if (!autoPlay || reduced || paused || count < 2) return undefined;
    const timer = window.setInterval(() => setActive((index) => (index + 1) % count), SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [autoPlay, count, paused, reduced]);

  useEffect(() => {
    if (reduced) return undefined;
    const stage = stageRef.current;
    if (!stage) return undefined;
    const onMove = (event) => {
      const rect = stage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      stage.style.setProperty('--lgc-x', x.toFixed(3));
      stage.style.setProperty('--lgc-y', y.toFixed(3));
    };
    const onLeave = () => {
      stage.style.setProperty('--lgc-x', '0');
      stage.style.setProperty('--lgc-y', '0');
    };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  const frames = useMemo(() => {
    const images = gallery.length ? gallery : slides.map((slide) => slide.image);
    const at = (offset) => images[(((active + offset) % images.length) + images.length) % images.length];
    return [
      { id: 'main', variant: 'main', image: current?.image || at(0) },
      { id: 'left-top', variant: 'left-top', image: at(1) },
      { id: 'right-top', variant: 'right-top', image: at(2) },
      { id: 'left-low', variant: 'left-low', image: at(3) },
      { id: 'right-low', variant: 'right-low', image: at(4) },
    ];
  }, [active, current, gallery, slides]);

  const go = (delta) => {
    if (count < 2) return;
    setActive((index) => (index + delta + count) % count);
  };

  return (
    <aside
      className={`lgc-visual${paused ? ' is-paused' : ''}`}
      aria-label="ROAD.rw connection stories"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <div className="lgc-visual-glow" aria-hidden="true" />
      <div className="lgc-visual-grid" aria-hidden="true" />
      <div className="lgc-particles" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => (
          <span
            key={index}
            style={{
              '--x': `${8 + ((index * 13) % 82)}%`,
              '--y': `${10 + ((index * 19) % 72)}%`,
              '--d': `${index * -0.8}s`,
              '--s': `${4 + (index % 3) * 2}px`,
            }}
          />
        ))}
      </div>

      <div className="lgc-stage" ref={stageRef} aria-hidden="true">
        {frames.map((frame) => (
          <figure key={`${frame.id}-${active}`} className={`lgc-frame lgc-frame--${frame.variant}`}>
            <StoryImage image={frame.image} priority={frame.variant === 'main'} />
            <span className="lgc-frame-sheen" />
          </figure>
        ))}
        <div className="lgc-reflection">
          <StoryImage image={current?.image || gallery[0]} />
        </div>
      </div>

      <div className="lgc-visual-top">
        <Link to="/" className="lgc-brand" aria-label="ROAD.rw home">
          <RoadMark />
          <span>ROAD<b>.rw</b></span>
        </Link>
        <span className="lgc-live-chip"><span /> Real moments. Real people.</span>
      </div>

      <div className="lgc-trust" aria-label="Why people trust ROAD.rw">
        <span><ShieldCheck size={13} aria-hidden="true" /> Verified</span>
        <span><Users size={13} aria-hidden="true" /> People first</span>
      </div>

      <div className="lgc-story" key={current?.id || active}>
        <p className="lgc-eyebrow"><Sparkles size={12} aria-hidden="true" /> {current?.eyebrow || 'Welcome'}</p>
        <h2 className="lgc-headline">
          {(current?.headline || []).map((line, index) => (
            <span key={line} style={{ '--line-i': index }}>
              {index === current.headline.length - 1 ? <em>{line}</em> : line}
            </span>
          ))}
        </h2>
        <p className="lgc-desc">{current?.description}</p>
        <ul className="lgc-points">
          {(current?.steps || []).slice(0, 3).map((step) => (
            <li key={step}><Check size={13} aria-hidden="true" /> {step}</li>
          ))}
        </ul>
        {current?.quote && <blockquote className="lgc-quote">“{current.quote}”</blockquote>}
      </div>

      {showControls && (
        <div className="lgc-controls" aria-label="Story controls">
          <button type="button" className="lgc-arrow" onClick={() => go(-1)} aria-label="Previous story">
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <div className="lgc-dots">
            {slides.map((slide, index) => (
              <button
                key={slide.id || index}
                type="button"
                className={`lgc-dot${index === active ? ' on' : ''}`}
                onClick={() => setActive(index)}
                aria-label={`Show story ${index + 1}`}
                aria-current={index === active ? 'true' : undefined}
              />
            ))}
          </div>
          <button type="button" className="lgc-arrow" onClick={() => go(1)} aria-label="Next story">
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          {autoPlay && (
            <button
              type="button"
              className="lgc-play"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          )}
        </div>
      )}

      {showControls && <div className="lgc-progress" aria-hidden="true"><span key={active} /></div>}
    </aside>
  );
}

export function LoginShell({ children, ariaLabel = 'Sign in to ROAD.NET', slides = [], gallery = [] }) {
  return (
    <div className="au-page lgc-page" role="main" aria-label={ariaLabel}>
      <AuthAmbientBackground />
      <main className="au-shell lgc-shell">
        <LoginVisualPanel slides={slides} gallery={gallery} />
        <section className="au-form-wrap lgc-form-wrap">
          <div className="au-card lgc-card">
            <div className="lgc-card-shine" aria-hidden="true" />
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}

export const LOGIN_GALLERY = [
  photo('1529156069898-49953e39b3ac', 1600),
  photo('1543269865-cbf427effbad', 1100),
  photo('1529634597503-139d3726fed5', 1100),
  photo('1506157786151-b8491531f063', 1000),
  photo('1516589178581-6cd7833ae3b2', 1000),
  photo('1531545514256-b1400bc00f31', 1000),
];
