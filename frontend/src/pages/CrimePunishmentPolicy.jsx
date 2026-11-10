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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50/50 p-0 text-slate-800">
      <div className="no-scrollbar flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
              <ShieldAlert className="h-3.5 w-3.5" /> Safety Guidelines
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">What is not allowed and what happens</h1>
            <p className="mt-1 text-sm text-slate-500">Clear community standards, enforcement actions, and safety expectations. Legal references marked “to be verified by a lawyer”.</p>
          </div>

          <section className="space-y-3">
            <h2 className="px-1 text-sm font-bold uppercase tracking-wider text-slate-900">Not Allowed</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {NOT_ALLOWED.map(({ title, desc, Icon }) => (
                <article key={title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><Icon className="h-5 w-5" /></div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{desc}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="px-1 text-sm font-bold uppercase tracking-wider text-slate-900">Consequences</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {CONSEQUENCES.map(({ step, title, desc, Icon, tone }) => (
                <article key={step} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${tone}`}>
                    <Icon className="h-3.5 w-3.5" /> Step {step}
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{desc}</p>
                </article>
              ))}
            </div>
          </section>

          <div className="rounded-2xl border border-amber-200/70 bg-amber-50 p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900"><AlertTriangle className="h-4 w-4" /> Child safety escalation</h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">Child safety cases are escalated immediately and handled with priority review and appropriate protective actions.</p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Safety tips</h3>
            <ul className="mt-2 space-y-2 text-xs text-slate-600">
              {['Never send money to strangers.', 'Meet in public places.', 'Use block and report features.', 'Protect your personal information.'].map((tip) => (
                <li key={tip} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /><span>{tip}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
