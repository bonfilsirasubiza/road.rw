import {
  Heart,
  ShieldCheck,
  MousePointerClick,
  Users,
} from 'lucide-react'

const TRUST_ITEMS = [
  {
    Icon: Heart,
    title: 'Meaningful Connections',
    desc: 'Find people who truly value you.',
  },
  {
    Icon: ShieldCheck,
    title: 'Your Safety First',
    desc: 'A trusted and secure platform.',
  },
  {
    Icon: MousePointerClick,
    title: 'Easy to Use',
    desc: 'Simple, smooth, and enjoyable experience.',
  },
  {
    Icon: Users,
    title: 'A Growing Community',
    desc: 'Connect with people across Rwanda.',
  },
]

const STYLES = `
/* =========================================
   WHY ROAD SECTION
========================================= */

.why-road-section {
  position: relative;
  width: 100%;
  background: #ffffff;
  padding: 10px 0 12px;
  font-family: 'Inter', Arial, sans-serif;
  overflow: hidden;
  box-sizing: border-box;
}

.why-road-section *,
.why-road-section *::before,
.why-road-section *::after {
  box-sizing: border-box;
}

.why-road-container {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 1.25rem;
}
@media (min-width: 640px) {
  .why-road-container { padding: 0 2rem; }
}
@media (min-width: 1024px) {
  .why-road-container { padding: 0 2.75rem; }
}

/* =========================================
   HEADING
========================================= */

.why-road-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13px;
  margin: 0 0 8px;
}

.why-road-title {
  margin: 0;
  padding: 0;
  color: #111B38;
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  letter-spacing: -0.4px;
}

.why-road-title span {
  color: #A30D32;
}

/* =========================================
   DARK RED DECORATIVE LINES
========================================= */

.why-road-line {
  display: block;
  width: 84px;
  height: 2px;
  flex-shrink: 0;
  border-radius: 10px;

  background: linear-gradient(
    90deg,
    #A30D32 0%,
    #790A27 50%,
    #A30D32 100%
  );

  opacity: 0.9;
}

/* =========================================
   FEATURES GRID
========================================= */

.why-road-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: stretch;
  width: 100%;
}

/* =========================================
   FEATURE CARD
========================================= */

.why-road-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  min-width: 0;
  padding: 0 12px;
}

/* Vertical dividers */

.why-road-card:not(:last-child)::after {
  content: '';
  position: absolute;
  right: 0;
  top: 16px;
  bottom: 2px;
  width: 1px;
  background: #E2E5EB;
}

/* =========================================
   ICON CIRCLE
========================================= */

.why-road-icon-wrap {
  width: 42px;
  height: 42px;
  min-width: 42px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 50%;
  background: #FFEDF2;
  color: #A30D32;

  margin-bottom: 7px;

  transition:
    transform 0.25s ease,
    background-color 0.25s ease;
}

.why-road-icon-wrap svg {
  width: 24px;
  height: 24px;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.why-road-card:hover .why-road-icon-wrap {
  background: #FFE0E9;
  transform: translateY(-2px);
}

/* =========================================
   FEATURE TITLE
========================================= */

.why-road-card-title {
  margin: 0 0 3px;
  padding: 0;

  color: #111B38;

  font-family: 'Inter', Arial, sans-serif;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.15px;
}

/* =========================================
   FEATURE DESCRIPTION
========================================= */

.why-road-card-desc {
  max-width: 180px;
  margin: 0;
  padding: 0;

  color: #475569;

  font-size: 9px;
  font-weight: 400;
  line-height: 1.5;
}

/* =========================================
   TABLET RESPONSIVENESS
========================================= */

@media (max-width: 768px) {

  .why-road-section {
    padding: 14px 0;
  }

  .why-road-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 25px;
  }

  .why-road-card {
    padding: 0 15px;
  }

  .why-road-card:nth-child(2)::after {
    display: none;
  }

  .why-road-card:nth-child(1)::after,
  .why-road-card:nth-child(3)::after {
    display: block;
    top: 5px;
    bottom: 5px;
  }

  .why-road-icon-wrap {
    width: 46px;
    height: 46px;
    min-width: 46px;
  }

  .why-road-card-title {
    font-size: 12px;
  }

  .why-road-card-desc {
    font-size: 10px;
  }
}

/* =========================================
   MOBILE RESPONSIVENESS
========================================= */

@media (max-width: 480px) {

  .why-road-section {
    padding: 14px 0;
  }

  .why-road-header {
    gap: 10px;
    margin-bottom: 22px;
  }

  .why-road-title {
    font-size: 21px;
  }

  .why-road-line {
    width: 45px;
  }

  .why-road-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 25px;
  }

  .why-road-card {
    padding: 0 8px;
  }

  .why-road-card::after {
    display: none;
  }

  .why-road-card:nth-child(odd)::after {
    display: block;
    top: 5px;
    bottom: 5px;
  }

  .why-road-icon-wrap {
    width: 44px;
    height: 44px;
    min-width: 44px;
    margin-bottom: 8px;
  }

  .why-road-icon-wrap svg {
    width: 23px;
    height: 23px;
  }

  .why-road-card-title {
    font-size: 11px;
  }

  .why-road-card-desc {
    font-size: 9px;
    max-width: 145px;
  }
}

/* =========================================
   EXTRA SMALL SCREENS
========================================= */

@media (max-width: 340px) {

  .why-road-section {
    padding: 12px 0;
  }

  .why-road-card {
    padding: 0 5px;
  }

  .why-road-title {
    font-size: 18px;
  }

  .why-road-line {
    width: 30px;
  }
}

/* =========================================
   ACCESSIBILITY
========================================= */

@media (prefers-reduced-motion: reduce) {
  .why-road-icon-wrap {
    transition: none;
  }
}
`

export default function WhyRoadSection() {
  return (
    <>
      <style>{STYLES}</style>

      {/* WHY ROAD SECTION */}
      <section
        className="why-road-section"
        aria-labelledby="why-road-heading"
      >
        <div className="why-road-container">

          {/* Section heading */}
          <div className="why-road-header" data-animate="blur-in">

            <div
              className="why-road-line"
              aria-hidden="true"
            />

            <h2
              className="why-road-title"
              id="why-road-heading"
            >
              Why <span>ROAD?</span>
            </h2>

            <div
              className="why-road-line"
              aria-hidden="true"
            />

          </div>

          {/* Trust features */}
          <div className="why-road-grid" data-animate-stagger data-stagger-step="90">

            {TRUST_ITEMS.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="why-road-card"
              >

                <div className="why-road-icon-wrap">
                  <Icon
                    aria-hidden="true"
                    focusable="false"
                  />
                </div>

                <h3 className="why-road-card-title">
                  {title}
                </h3>

                <p className="why-road-card-desc">
                  {desc}
                </p>

              </div>
            ))}

          </div>

        </div>
      </section>
    </>
  )
}
