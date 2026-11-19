import { useState } from 'react'
import { Brain, Send, Sparkles } from 'lucide-react'
import { SectionCard, Button, Textarea, EmptyState } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { askFantasyAssistant } from '../../api/fantasy'
import ExperienceCard from './ExperienceCard'

const PROMPTS = [
  'Help me feel safer about meeting someone',
  'How can I improve my profile?',
  'What should I think about before planning?',
  'Show me ideas for adventure and travel',
]

export default function FantasyAssistant() {
  const toast = useToast()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const ask = async (text) => {
    const question = (text ?? message).trim()
    if (!question) return
    setBusy(true)
    try {
      setResult(await askFantasyAssistant(question))
      setMessage('')
    } catch (err) {
      toast.error(err?.message || 'The assistant could not answer right now')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <span className="px-cine-badge">
            <Brain className="h-3.5 w-3.5" aria-hidden="true" /> Private guide
          </span>
          <h1 className="mt-3 flex items-center gap-2 px-cine-title">Fantasy assistant</h1>
          <p className="px-cine-copy mt-2">
            A private, rule-based guide. It suggests published ideas and safety steps, but it never grants
            consent and never contacts anyone for you.
          </p>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask()
            }}
            className="px-cine-form"
          >
            <Textarea
              label="What would you like help with?"
              rows={3}
              maxLength={1000}
              placeholder="Ask about ideas, your profile, planning or safety."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="px-cine-tabs">
                {PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => ask(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
              <Button type="submit" loading={busy} leftIcon={<Send className="h-4 w-4" />}>
                Ask
              </Button>
            </div>
          </form>
        </SectionCard>
      </section>

      {!result ? (
        <EmptyState
          className="px-cine-empty"
          icon={Sparkles}
          title="No question yet"
          description="Choose a prompt or write your own. Nothing you type is shared with other members."
        />
      ) : (
        <>
          <section className="px-cine-section" data-px-reveal>
            <SectionCard className="px-cine-card px-cine-card--pad">
              <span className="px-cine-badge">Assistant</span>
              <p className="px-cine-copy mt-3 whitespace-pre-wrap">{result.reply}</p>
              {(result.suggestions || []).length > 0 && (
                <ul className="px-cine-list mt-4">
                  {result.suggestions.map((suggestion) => (
                    <li key={suggestion} className="px-cine-list-item text-xs text-slate-600">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" /> {suggestion}
                    </li>
                  ))}
                </ul>
              )}
              {result.disclaimer && (
                <p className="px-cine-copy mt-4 rounded-[22px] border border-line bg-white/75 p-3 text-xs backdrop-blur-md">
                  {result.disclaimer}
                </p>
              )}
            </SectionCard>
          </section>

          {(result.ideas || []).length > 0 && (
            <section className="px-cine-section" data-px-reveal>
              <div className="px-cine-head">
                <h2 className="px-cine-title !text-xl">Ideas you can explore</h2>
              </div>
              <div className="px-cine-grid">
                {result.ideas.map((exp) => <ExperienceCard key={exp.id} exp={exp} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
