import { useMemo, useState } from 'react'
import {
  Phone, Video, BellOff, Bell, FileText, Image as ImageIcon, Film, FolderOpen,
  Flag, ShieldOff, HeartOff, Check,
} from 'lucide-react'
import Avatar from './Avatar'
import VerificationTick from '../VerificationTick'
import { categorize, formatSize } from './helpers'

const FILE_ICON = { image: ImageIcon, video: Film, audio: FileText, document: FileText, other: FileText }

/**
 * Column C — who you are talking to, quick actions, shared files and the
 * privacy section. On tablet and below it is rendered by the parent as a
 * slide-over / bottom sheet; this component is layout-agnostic.
 */
export default function DetailsPanel({
  otherUser, online, muted, onToggleMute, onVoice, onVideo, canVoice, canVideo,
  sharedFiles = [], onReport, onBlock, onEndConnection,
}) {
  const [showAllFiles, setShowAllFiles] = useState(false)

  const files = useMemo(() => sharedFiles.filter((f) => f.name), [sharedFiles])
  const visibleFiles = showAllFiles ? files : files.slice(0, 3)

  const subtitle = otherUser?.username
    ? `@${otherUser.username}${otherUser.city ? ` · ${otherUser.city}` : ''}`
    : otherUser?.city || ''

  return (
    <div className="rd-msg-scroll flex h-full min-h-0 flex-col overflow-y-auto overflow-x-hidden p-4">
      <div className="group flex flex-col items-center text-center">
        <Avatar user={otherUser} size={88} online={online} />
        <div className="mt-3 flex items-center gap-1.5">
          <h2 className="rd-msg-heading text-xl font-bold">{otherUser?.displayName || 'Member'}</h2>
          <VerificationTick user={otherUser} size="md" />
        </div>
        {subtitle && <p className="rd-msg-muted mt-0.5 text-xs">{subtitle}</p>}
        <span
          className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{ background: 'rgba(31,157,98,0.12)', color: 'var(--c-online)' }}
        >
          <Check className="h-3 w-3" /> Connected
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 [@media(pointer:coarse)]:opacity-100">
        <button type="button" onClick={onVoice} className="rd-msg-btn rd-msg-btn-outline flex-col gap-1 py-3 text-[11px]" title={canVoice ? 'Voice call' : 'Paid feature'}>
          <Phone className="h-4 w-4" /> Voice
        </button>
        <button type="button" onClick={onVideo} className="rd-msg-btn rd-msg-btn-outline flex-col gap-1 py-3 text-[11px]" title={canVideo ? 'Video call' : 'Paid feature'}>
          <Video className="h-4 w-4" /> Video
        </button>
        <button type="button" onClick={onToggleMute} aria-pressed={muted} className="rd-msg-btn rd-msg-btn-outline flex-col gap-1 py-3 text-[11px]">
          {muted ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />} {muted ? 'Unmute' : 'Mute'}
        </button>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="rd-msg-heading text-sm font-bold">Shared files</h3>
          {files.length > 3 && (
            <button type="button" onClick={() => setShowAllFiles((v) => !v)} className="rd-msg-focus text-[11px] font-semibold" style={{ color: 'var(--c-crimson)' }}>
              {showAllFiles ? 'Show less' : `See all (${files.length})`}
            </button>
          )}
        </div>
        {files.length === 0 ? (
          <p className="rd-msg-muted mt-2 text-xs">No files shared yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {visibleFiles.map((f) => {
              const Icon = FILE_ICON[categorize(f.mimeType, f.name)] || FileText
              return (
                <li key={f.id}>
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rd-msg-focus flex items-center gap-2.5 rounded-xl border border-[color:var(--c-border)] px-2.5 py-2 hover:bg-[color:var(--c-hover)]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg rd-msg-blush text-[var(--c-crimson)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{f.name}</span>
                      <span className="rd-msg-muted block text-[10px]">{formatSize(f.size) || 'File'}</span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        )}
        {files.length === 0 && (
          <span className="rd-msg-muted mt-3 inline-flex items-center gap-1.5 text-[11px]">
            <FolderOpen className="h-3.5 w-3.5" /> Files you exchange appear here.
          </span>
        )}
      </div>

      <div className="mt-6">
        <h3 className="rd-msg-heading text-sm font-bold">Privacy</h3>
        <div className="mt-2 space-y-2">
          <button type="button" onClick={onReport} className="rd-msg-btn rd-msg-btn-outline w-full justify-start px-3.5 text-xs">
            <Flag className="h-4 w-4" /> Report conversation
          </button>
          <button type="button" onClick={onBlock} className="rd-msg-btn rd-msg-btn-outline w-full justify-start px-3.5 text-xs">
            <ShieldOff className="h-4 w-4" /> Block
          </button>
          <button type="button" onClick={onEndConnection} className="rd-msg-btn rd-msg-danger w-full justify-start px-3.5 text-xs">
            <HeartOff className="h-4 w-4" /> End connection
          </button>
        </div>
      </div>
    </div>
  )
}
