import { Link } from 'react-router-dom'
import {
  LifeBuoy,
  ShieldCheck,
  Flag,
  CreditCard,
  MessageCircle,
  UserRound,
  ArrowRight,
  Mail,
} from 'lucide-react'

const TOPICS = [
  {
    id: 'safety',
    icon: ShieldCheck,
    title: 'Safety and reporting',
    body: 'Block or report a member, story, message, or fantasy experience from the Safety Center. Every report is reviewed by our safety team, and you can follow its progress in Reports.',
    to: '/safety',
    cta: 'Open Safety Center',
  },
  {
    id: 'reports',
    icon: Flag,
    title: 'Your reports',
    body: 'See the reports you have filed, their current moderation status, and when they were resolved. Reports are private to you and the safety team.',
    to: '/support/reports',
    cta: 'View my reports',
  },
  {
    id: 'plans',
    icon: CreditCard,
    title: 'Wallet, plans and billing',
    body: 'Manage your subscription, review daily and monthly plan limits, and check your wallet balance from Wallet & Plans. Payments are charged in FRW.',
    to: '/subscription',
    cta: 'Manage plans',
  },
  {
    id: 'messages',
    icon: MessageCircle,
    title: 'Messages and connections',
    body: 'Introductions, connection requests, and message limits are managed from Connection. If a conversation is not working, check your plan limits or contact support.',
    to: '/connection',
    cta: 'Go to Connection',
  },
  {
    id: 'account',
    icon: UserRound,
    title: 'Profile and account',
    body: 'Update your profile, preferences, notifications, and privacy settings from Account. Some changes, such as verification details, are reviewed before they appear publicly.',
    to: '/settings',
    cta: 'Open settings',
  },
]

const FAQ = [
  {
    q: 'How long does a report take?',
    a: 'Reports are triaged by the safety team. Urgent safety reports are prioritised, and the status on your Reports page updates as moderation progresses.',
  },
  {
    q: 'Who can see my reports?',
    a: 'Only you and the authorised safety team. Other members never see who reported them or the content of your report.',
  },
  {
    q: 'How do daily and monthly limits work?',
    a: 'Daily and monthly limits reset on a rolling calendar basis. Your current usage and the limits for your plan are shown where the action happens, before you confirm it.',
  },
  {
    q: 'Can I get a refund?',
    a: 'Billing questions are handled by support. Include your account email and, where possible, the payment reference so we can find the transaction quickly.',
  },
]

export default function HelpCenter() {
  return (
    <div className="px-cine-page">
      <section className="px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge"><LifeBuoy size={12} aria-hidden="true" /> Support</span>
            <h1 className="px-cine-title" style={{ marginTop: 10 }}>Help Center</h1>
            <p className="px-cine-copy">Answers, safety tools, and the fastest way to reach the ROAD.RW team.</p>
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4" data-px-reveal>
        <p className="text-sm font-bold text-red-800">In immediate danger?</p>
        <p className="mt-1 text-sm text-red-700">
          Contact local emergency services first. ROAD.RW safety tools support
          reporting and blocking, but they are not a substitute for emergency help.
        </p>
      </div>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <h2 className="px-cine-title" style={{ fontSize: 26 }}>Browse topics</h2>
            <p className="px-cine-copy">Find help for safety, reports, plans, messages, and account settings.</p>
          </div>
        </div>
        <div className="px-cine-grid px-cine-grid--wide">
          {TOPICS.map(({ id, icon: Icon, title, body, to, cta }) => (
            <div key={id} className="px-cine-card px-cine-card--pad flex flex-col" data-px-reveal>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-50 text-portal-accent ring-1 ring-slate-100">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-extrabold text-slate-900">{title}</h3>
              <p className="mt-1.5 flex-1 text-sm text-slate-600">{body}</p>
              <Link
                to={to}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-portal-accent hover:underline"
              >
                {cta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <h2 className="px-cine-title" style={{ fontSize: 26 }}>Common questions</h2>
            <p className="px-cine-copy">Quick answers to frequent questions about safety, limits, and support.</p>
          </div>
        </div>
        <div className="px-cine-card overflow-hidden">
          <div className="divide-y divide-slate-100">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group px-5 py-4 sm:px-6">
                <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                  <span className="flex items-center justify-between gap-3">
                    {q}
                    <span className="text-lg leading-none text-slate-400 transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden="true">+</span>
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-portal-accent ring-1 ring-slate-100">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Still need help?</h3>
              <p className="mt-1 text-sm text-slate-600">
                Email support from the address on your account and include what happened, where it happened, and any reference number you can see.
              </p>
            </div>
          </div>
          <a
            href="mailto:support@road.rw"
            className="px-btn px-btn--red"
          >
            Email support
          </a>
        </div>
      </section>
    </div>
  )
}
