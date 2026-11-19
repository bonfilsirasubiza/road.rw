import { AlertTriangle, ShieldBan, Clock3, UserX, Wallet, ShieldAlert, Scale, CheckCircle2 } from 'lucide-react'

const NOT_ALLOWED = [
  { title: 'Harassment or abuse', desc: 'Bullying, threats, intimidation, hate, or repeated unwanted contact.', Icon: ShieldBan },
  { title: 'Fraud and scams', desc: 'Impersonation, fake payments, deceptive listings, or attempts to steal money/information.', Icon: AlertTriangle },
  { title: 'Unsafe meetups & coercion', desc: 'Pressuring users, ignoring consent/boundaries, or arranging unsafe interactions.', Icon: ShieldAlert },
  { title: 'Illegal or harmful content', desc: 'Content that violates applicable law, platform rules, or community safety standards.', Icon: Scale },
]

const CONSEQUENCES = [
  { step: '1', title: 'Warning', desc: 'First-time/minor violations may receive guidance and a formal warning.', Icon: CheckCircle2, tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  { step: '2', title: 'Content removal', desc: 'Violating content, listings, or messages may be removed.', Icon: ShieldBan, tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  { step: '3', title: 'Temporary suspension', desc: 'Access may be restricted while the case is reviewed.', Icon: Clock3, tone: 'bg-orange-50 text-orange-700 border-orange-200' },
  { step: '4', title: 'Permanent ban', desc: 'Serious/repeated violations can result in account termination.', Icon: UserX, tone: 'bg-rose-50 text-rose-700 border-rose-200' },
  { step: '5', title: 'Account/wallet freeze', desc: 'Funds/features may be frozen during fraud/safety investigations.', Icon: Wallet, tone: 'bg-slate-100 text-slate-700 border-slate-200' },
]

export default function CrimePunishmentPolicy() {
  return (
    <div className="px-cine-page h-full min-h-full">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <h2 className="px-cine-title">What is not allowed and what happens</h2>
            <p className="px-cine-copy">
              Clear community standards, enforcement actions, and safety expectations. Legal references marked “to be verified by a lawyer”.
            </p>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <h2 className="px-cine-title">Not Allowed</h2>
        </div>
        <div className="px-cine-grid">
          {NOT_ALLOWED.map(({ title, desc, Icon }) => (
            <article key={title} className="px-cine-card px-cine-card--pad">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                  <p className="px-cine-copy mt-1">{desc}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <h2 className="px-cine-title">Consequences</h2>
        </div>
        <div className="px-cine-grid px-cine-grid--tight">
          {CONSEQUENCES.map(({ step, title, desc, Icon, tone }) => (
            <article key={step} className="px-cine-card px-cine-card--pad">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${tone}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" /> Step {step}
              </span>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
              <p className="px-cine-copy mt-1">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="px-cine-card px-cine-card--pad" data-px-reveal>
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" /> Child safety escalation
        </h3>
        <p className="px-cine-copy mt-1">
          Child safety cases are escalated immediately and handled with priority review and appropriate protective actions.
        </p>
      </div>

      <div className="px-cine-card px-cine-card--pad" data-px-reveal>
        <h3 className="text-sm font-bold text-slate-900">Safety tips</h3>
        <ul className="px-cine-list mt-3">
          {['Never send money to strangers.', 'Meet in public places.', 'Use block and report features.', 'Protect your personal information.'].map((tip) => (
            <li key={tip} className="px-cine-list-item">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span className="text-xs text-slate-600">{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
