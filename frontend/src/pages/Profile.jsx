import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ErrorBanner, inputClass } from '../components/Form'
import Modal from '../components/Modal'
import { GENDER_LABELS } from '../data/options'
import InterestPicker from '../components/InterestPicker'
import LanguagePicker from '../components/LanguagePicker'
import MoneyPanel from '../components/rewards/MoneyPanel'
import VoucherList from '../components/rewards/VoucherList'
import TrustBadge from '../components/TrustBadge'
import { trustApi } from '../api/trust'
import Reveal from '../components/motion/Reveal'
import { profileCopy } from '../content/profileCopy'
import { rewardsCopy, fill } from '../content/rewardsCopy'
import { completenessChecklist } from '../utils/profileCompleteness'
import { badgesForProfile, BADGE_ICONS } from '../config/profileBadges'
import { ProfileService } from '../services/profileService'
import { useRewards, rewardsActions } from '../store/rewardsStore'
import { getImage, resolveMediaUrl } from '../config/images'
import {
  UserRound, Sparkles, Settings, Target, Languages as LangIcon, ShieldCheck,
  ImagePlus, Compass, MessagesSquare, ShieldAlert, Users, Camera, BadgeCheck,
  Wallet as WalletIcon, Ticket, Loader2, Eye, Copy, Check, Trash2, MapPin, Cake, Globe, Lock,
} from 'lucide-react'

const fmt = (v) => Number(v || 0).toLocaleString('en-US')

const PHOTO_FILTERS = [
  { key: 'original', label: 'Original', css: 'none' },
  { key: 'warm', label: 'Warm', css: 'saturate(1.15) sepia(0.18) brightness(1.04)' },
  { key: 'cool', label: 'Cool', css: 'saturate(0.95) hue-rotate(-8deg) brightness(1.03)' },
  { key: 'mono', label: 'Mono', css: 'grayscale(1) contrast(1.08)' },
  { key: 'vivid', label: 'Vivid', css: 'saturate(1.35) contrast(1.08)' },
]

function PhotoFilterModal({ photo, busy, onClose, onApply }) {
  const [filter, setFilter] = useState(PHOTO_FILTERS[0])
  useEffect(() => {
    if (photo) setFilter(PHOTO_FILTERS[0])
  }, [photo])

  if (!photo) return null
  return (
    <Modal open onClose={busy ? undefined : onClose} title="Choose your photo" size="md" hideClose={busy}>
      <div className="overflow-hidden rounded-xl bg-slate-100">
        <img src={photo.url} alt="New profile photo preview" className="mx-auto max-h-72 w-full object-contain" style={{ filter: filter.css }} />
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {PHOTO_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            disabled={busy}
            onClick={() => setFilter(f)}
            data-testid={`photo-filter-${f.key}`}
            className={`rounded-lg px-1 py-2 text-[11px] font-semibold ring-1 transition ${
              filter.key === f.key
                ? 'bg-brand-600 text-white ring-brand-600'
                : 'bg-white text-slate-600 ring-line hover:ring-brand-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="mt-5 flex gap-3">
        <button type="button" onClick={onClose} disabled={busy} className="btn-secondary flex-1">
          Cancel
        </button>
        <button type="button" onClick={() => onApply(filter)} disabled={busy} className="btn-primary flex flex-1 items-center justify-center gap-2">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {busy ? 'Uploading…' : 'Use photo'}
        </button>
      </div>
    </Modal>
  )
}

function Section({ title, subtitle, icon: Icon, action, children, className = '' }) {
  return (
    <section data-testid="profile-section" className={`rounded-portal-card border border-line bg-white p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-heading">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Chip({ icon: Icon, children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-slate-50 text-slate-600 ring-slate-200',
    brand: 'bg-brand-50 text-brand-700 ring-brand-200',
    verified: 'bg-white text-brand-700 ring-brand-200',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${tones[tone]}`}>
      {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {children}
    </span>
  )
}

export default function Profile() {
  const { user, setUserData, logout } = useAuth()
  const toast = useToast()
  const rewards = useRewards()

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [trust, setTrust] = useState(null)
  const [rewardBadges, setRewardBadges] = useState([])
  const [extras, setExtras] = useState(() => ProfileService.getExtras())
  const [preview, setPreview] = useState(false)

  const [editName, setEditName] = useState(false)
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState(null)
  const [uploading, setUploading] = useState(null)
  const [pendingPhoto, setPendingPhoto] = useState(null)
  const [imageError, setImageError] = useState(null)
  const [portraitBroken, setPortraitBroken] = useState(false)
  const [onlinePortraitFailed, setOnlinePortraitFailed] = useState(false)
  const [coverFailed, setCoverFailed] = useState(false)
  const [onlineCoverFailed, setOnlineCoverFailed] = useState(false)

  const [money, setMoney] = useState(null)
  const [discountsOpen, setDiscountsOpen] = useState(false)
  const [copiedRef, setCopiedRef] = useState(false)

  const [privacy, setPrivacy] = useState(extras.privacy)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setLoadError(null)
    api.get('/me/profile')
      .then((res) => setProfile(res.data))
      .catch((err) => setLoadError(err?.message || 'We could not load your profile.'))
      .finally(() => setLoading(false))
    api.get('/rewards/badges')
      .then((res) => setRewardBadges(Array.isArray(res.data) ? res.data : []))
      .catch(() => setRewardBadges([]))
  }, [])

  useEffect(() => { load() }, [load, user?.id])

  useEffect(() => {
    let cancelled = false
    trustApi.getMyScore()
      .then((res) => { if (!cancelled) setTrust(res.data) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [user?.id])

  const saveName = async (e) => {
    e.preventDefault()
    setNameError(null)
    try {
      const { data } = await api.patch('/me', { displayName: name.trim() })
      setUserData(data)
      setEditName(false)
      toast.success('Display name updated.')
    } catch (err) {
      setNameError(err.response?.data?.message || 'We could not update your name.')
    }
  }

  const validateImageFile = (file) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowed.includes(file.type)) return 'Choose a JPEG, PNG, WebP or GIF.'
    if (file.size > 5 * 1024 * 1024) return 'That image is larger than 5MB.'
    return null
  }

  const uploadProfileFile = async (file) => {
    setUploading('profile')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await api.post('/me/profile-image', fd)
      setUserData(data)
      setPendingPhoto(null)
      toast.success('Photo updated.')
    } catch (error) {
      setImageError(error.response?.data?.message || 'We could not upload that photo.')
    } finally {
      setUploading(null)
    }
  }

  const onFile = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const err = validateImageFile(file)
    if (err) { setImageError(err); return }
    setImageError(null)
    setPendingPhoto({ file, url: URL.createObjectURL(file) })
  }

  const closeFilter = () => {
    if (pendingPhoto?.url) URL.revokeObjectURL(pendingPhoto.url)
    setPendingPhoto(null)
  }

  const applyPhotoFilter = async (filter) => {
    if (!pendingPhoto) return
    try {
      const bitmap = await createImageBitmap(pendingPhoto.file)
      const max = 1200
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const ctx = canvas.getContext('2d')
      ctx.filter = filter.css
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
      URL.revokeObjectURL(pendingPhoto.url)
      if (!blob) throw new Error('Could not prepare that photo.')
      await uploadProfileFile(new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' }))
    } catch (error) {
      setImageError(error?.message || 'We could not prepare that photo.')
    }
  }

  const onInterests = (list) => {
    const trimmed = list.slice(0, 12)
    setExtras((e) => ({ ...e, interests: trimmed }))
    ProfileService.saveInterests(trimmed).catch(() => toast.error(profileCopy.interests.error))
  }

  const addLanguages = async (names) => {
    const fresh = names.filter((n) => !(user?.languages || []).includes(n))
    if (fresh.length === 0) return
    try {
      const { data } = await api.post('/me/languages', { languages: fresh })
      setUserData(data)
      toast.success('Language added.')
    } catch (err) {
      toast.error(err.response?.data?.message || profileCopy.languages.error)
    }
  }

  const togglePrivacy = (key) => {
    const next = { ...privacy, [key]: !privacy[key] }
    setPrivacy(next)
    ProfileService.savePrivacy({ [key]: next[key] })
      .then(() => toast.success(profileCopy.privacy.saved))
      .catch(() => toast.error(profileCopy.privacy.error))
  }

  const copyReferral = async () => {
    if (!rewards.referralCode) return
    try {
      await navigator.clipboard?.writeText(rewards.referralCode)
      setCopiedRef(true)
      window.setTimeout(() => setCopiedRef(false), 2000)
      toast.success(rewardsCopy.referral.copied)
    } catch { /* clipboard unavailable */ }
  }

  const doDelete = async () => {
    if (deleteConfirm.trim() !== profileCopy.account.confirmWord) {
      toast.error(profileCopy.account.confirmError)
      return
    }
    setDeleting(true)
    try {
      await ProfileService.requestDeletion()
      toast.success(profileCopy.account.deleted)
      setDeleteOpen(false)
      logout()
    } catch (err) {
      toast.error(err?.message || profileCopy.account.unsupported)
    } finally {
      setDeleting(false)
    }
  }

  const interests = extras.interests ?? profile?.preference?.interests ?? []
  const intentions = (profile?.preference?.intentions || []).map((v) => v.replace(/_/g, ' ').toLowerCase())
  const completeness = useMemo(
    () => completenessChecklist({ user: { ...user, bio: extras.bio ?? user?.bio }, profile, extras }),
    [user, profile, extras],
  )
  const badges = useMemo(() => badgesForProfile({ user, trust, badges: rewardBadges }), [user, trust, rewardBadges])
  const stats = {
    connections: profile?.connectionStats?.connections ?? 0,
    moments: Array.isArray(profile?.moments) ? profile.moments.length : 0,
    bookings: Array.isArray(profile?.bookings) ? profile.bookings.length : 0,
    events: Array.isArray(profile?.events) ? profile.events.length : 0,
  }
  const tier = rewards.tier || { label: 'Rookie' }
  const portrait = user?.profileImage || ''

  // Every profile image has a real online fallback, so a member without an
  // upload still sees a face and a cover rather than two empty placeholders.
  const onlinePortrait = useMemo(
    () => getImage(`member portrait ${user?.username || user?.displayName || user?.id || 'profile'}`, { w: 224, h: 224 }).src,
    [user?.username, user?.displayName, user?.id],
  )
  const portraitSrc = portrait && !portraitBroken
    ? portrait
    : (onlinePortraitFailed ? '' : onlinePortrait)
  const coverUpload = resolveMediaUrl(user?.backgroundImage || '')
  const onlineCover = useMemo(
    () => getImage(`city ${user?.city || ''} ${user?.country || ''} travel`, { w: 1000, h: 320 }).src,
    [user?.city, user?.country],
  )
  // Prefer the member's uploaded cover, fall back to an online one, and only
  // then to nothing. A failed upload must not leave the banner blank.
  const coverSrc = coverUpload && !coverFailed
    ? coverUpload
    : (onlineCoverFailed ? '' : onlineCover)
  const onCoverError = () => {
    if (coverUpload && !coverFailed) setCoverFailed(true)
    else setOnlineCoverFailed(true)
  }

  return (
    <div data-testid="profile-page" className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <Reveal dir="up">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-700">
              <UserRound className="h-3 w-3" aria-hidden="true" /> {profileCopy.title}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-heading sm:text-3xl">{profileCopy.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">{profileCopy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setPreview((p) => !p)}
            data-testid="profile-preview-toggle"
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-4 w-4" aria-hidden="true" /> {preview ? profileCopy.previewClose : profileCopy.preview}
          </button>
        </div>
      </Reveal>

      <ErrorBanner message={loadError} />
      {preview && (
        <p className="rounded-xl bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-600">
          You are previewing your profile as other members see it.
        </p>
      )}

      {/* Identity */}
      <Reveal dir="up" tone="soft">
        <section data-testid="profile-identity" className="overflow-hidden rounded-portal-card border border-line bg-white">
          {/* Cover photo: the member's upload, or a city image online, melting
              into the white card so the identity block still reads on white. */}
          {coverSrc && (
            <div className="relative h-36 w-full overflow-hidden bg-slate-100 sm:h-44">
              <img src={coverSrc} alt="" loading="lazy" onError={onCoverError} className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" aria-hidden="true" />
            </div>
          )}
          <div className="flex flex-col items-center px-5 pb-5 text-center sm:px-7 sm:pb-7">
            <div className={`relative ${coverSrc ? '-mt-12' : 'pt-5 sm:pt-7'}`}>
              <div data-testid="profile-portrait" className="h-24 w-24 overflow-hidden rounded-full border border-line bg-slate-100 sm:h-28 sm:w-28">
                {portraitSrc ? (
                  <img
                    src={portraitSrc}
                    alt={`${user?.displayName || 'Member'} portrait`}
                    width={112}
                    height={112}
                    loading="lazy"
                    onError={() => {
                      if (portrait && !portraitBroken) setPortraitBroken(true)
                      else setOnlinePortraitFailed(true)
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-slate-400">
                    <UserRound className="h-12 w-12" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                )}
              </div>
              {!preview && (
                <label className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-brand-500 text-white shadow-md transition hover:bg-brand-700">
                  {uploading === 'profile' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onFile} aria-label="Change profile photo" />
                </label>
              )}
            </div>
            {imageError && <p className="mt-2 text-xs font-semibold text-brand-700">{imageError}</p>}

            <div className="mt-4">
              {editName ? (
                <form onSubmit={saveName} className="flex flex-wrap items-center justify-center gap-2">
                  <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-label={profileCopy.editName}
                    className={`${inputClass()} w-52 rounded-lg px-3 py-1.5 text-center text-sm`}
                  />
                  <button type="submit" className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">Save</button>
                  <button type="button" onClick={() => setEditName(false)} className="text-sm text-slate-400 hover:text-slate-600">Cancel</button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <h2 className="text-2xl font-extrabold tracking-tight text-heading">{user?.displayName || 'Your name'}</h2>
                  {!preview && (
                    <button type="button" onClick={() => { setName(user?.displayName || ''); setEditName(true) }} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200">
                      {profileCopy.editName}
                    </button>
                  )}
                </div>
              )}
              {nameError && <p className="mt-1 text-xs font-semibold text-brand-700">{nameError}</p>}
              <p className="mt-1 text-sm text-slate-500">@{user?.username}</p>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {user?.verified && <Chip icon={ShieldCheck} tone="verified">Verified</Chip>}
              {(user?.blueTick || user?.roadManager) && <Chip icon={BadgeCheck} tone="brand">Road Manager</Chip>}
              {(user?.city || user?.country) && <Chip icon={MapPin}>{[user?.city, user?.country].filter(Boolean).join(', ')}</Chip>}
              {user?.gender && <Chip icon={UserRound}>{GENDER_LABELS[user.gender] || user.gender}</Chip>}
              {user?.dob && <Chip icon={Cake}>{user.dob}</Chip>}
              {(user?.languages?.length || 0) > 0 && <Chip icon={LangIcon}>{user.languages.join(', ')}</Chip>}
              {trust?.communityTrusted && <Chip icon={ShieldCheck} tone="brand">Community trusted</Chip>}
            </div>

            {!preview && user?.email && <p className="mt-3 text-xs text-slate-400">{user.email}</p>}

            {/* Stats */}
            <div data-testid="profile-stats" className="mt-6 grid w-full max-w-lg grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                [profileCopy.stats.connections, stats.connections, Users],
                [profileCopy.stats.moments, stats.moments, Camera],
                [profileCopy.stats.bookings, stats.bookings, Ticket],
                [profileCopy.stats.events, stats.events, Compass],
              ].map(([label, value, Icon]) => (
                <div key={label} className="rounded-2xl border border-line bg-white p-3 text-center">
                  <Icon className="mx-auto h-4 w-4 text-brand-600" aria-hidden="true" />
                  <div className="mt-1 text-xl font-extrabold text-heading">{fmt(value)}</div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* Completeness */}
      <CompletenessCard completeness={completeness} />

      {/* Road status & rewards */}
      <Reveal dir="up" tone="soft">
        <section data-testid="profile-road" className="rounded-portal-card border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><WalletIcon className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-heading">{profileCopy.road.title}</h2>
                <p className="text-xs text-slate-500">{profileCopy.road.body}</p>
              </div>
            </div>
            <Link to="/rewards" className="text-xs font-semibold text-brand-700 hover:underline">{profileCopy.road.open}</Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{profileCopy.road.tier}</div>
              <div className="mt-1 text-lg font-extrabold text-heading">{tier.label}</div>
              <div className="text-xs text-slate-400">{rewards.nextTier ? fill(profileCopy.road.toNext, { n: fmt(rewards.pointsToNext), level: rewards.nextTier.label }) : profileCopy.road.top}</div>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{profileCopy.road.points}</div>
              <div data-testid="profile-points" className="mt-1 text-lg font-extrabold text-heading">{fmt(rewards.points)}</div>
              <div className="text-xs text-slate-400">{fill(rewardsCopy.estValue, { n: fmt(rewards.pointsValueRwf) })}</div>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{profileCopy.road.wallet}</div>
              <div data-testid="profile-wallet" className="mt-1 text-lg font-extrabold text-heading">₣{fmt(rewards.wallet)}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMoney((m) => (m === 'withdraw' ? null : 'withdraw'))}
                  aria-expanded={money === 'withdraw'}
                  data-testid="profile-withdraw"
                  className="inline-flex items-center rounded-full bg-brand-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-700"
                >
                  {profileCopy.road.withdraw}
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountsOpen((o) => !o)}
                  aria-expanded={discountsOpen}
                  data-testid="profile-discounts"
                  className="inline-flex items-center gap-1 rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {profileCopy.road.discounts}
                  {rewards.vouchers.length > 0 && <span className="rounded-full bg-brand-50 px-1.5 text-[10px] font-bold text-brand-700">{rewards.vouchers.length}</span>}
                </button>
              </div>
            </div>
          </div>

          {money && (
            <MoneyPanel
              open
              mode={money}
              balance={Number(rewards.wallet) || 0}
              onClose={() => setMoney(null)}
              onToast={(text) => toast.success(text)}
              onDone={() => load()}
            />
          )}
          {discountsOpen && <VoucherList vouchers={rewards.vouchers} onClose={() => setDiscountsOpen(false)} />}
        </section>
      </Reveal>

      {/* Badges */}
      <Section title={profileCopy.badges.title} subtitle={profileCopy.badges.subtitle} icon={BadgeCheck}>
        {badges.length === 0 ? (
          <p className="text-sm text-slate-400">{profileCopy.badges.empty}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => {
              const Icon = BADGE_ICONS[b.icon] || BadgeCheck
              return (
                <span key={b.key} data-testid="profile-badge" className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {b.label}{b.level ? ` · ${b.level}` : ''}
                </span>
              )
            })}
          </div>
        )}
      </Section>

      {/* About (bio) */}
      <AboutCard
        bio={extras.bio ?? user?.bio ?? ''}
        preview={preview}
        onSaved={(value) => setExtras((e) => ({ ...e, bio: value }))}
        toast={toast}
      />

      {/* Interests */}
      <Section title={profileCopy.interests.title} subtitle={fill(profileCopy.interests.limit, { n: 12 })} icon={Sparkles}>
        <div className="mb-3 flex flex-wrap gap-2">
          {interests.length === 0
            ? <p className="text-sm text-slate-400">{profileCopy.interests.empty}</p>
            : interests.map((i) => <Chip key={i} icon={Sparkles}>{i}</Chip>)}
        </div>
        {!preview && <InterestPicker value={interests} onChange={onInterests} collapseAfter={8} />}
      </Section>

      {/* Intentions */}
      <Section title={profileCopy.intentions.title} icon={Target}>
        {intentions.length === 0
          ? <p className="text-sm text-slate-400">{profileCopy.intentions.empty}</p>
          : <div className="flex flex-wrap gap-2">{intentions.map((i) => <Chip key={i} icon={Target}>{i}</Chip>)}</div>}
      </Section>

      {/* Languages */}
      <Section title={profileCopy.languages.title} subtitle={profileCopy.languages.note} icon={LangIcon}>
        <div className="mb-3 flex flex-wrap gap-2">
          {(user?.languages?.length || 0) === 0
            ? <p className="text-sm text-slate-400">{profileCopy.languages.empty}</p>
            : user.languages.map((l) => <Chip key={l} icon={LangIcon}>{l}</Chip>)}
        </div>
        {!preview && <LanguagePicker value={[]} onChange={addLanguages} />}
      </Section>

      {/* Locked profile info */}
      <Section title={profileCopy.info.title} subtitle={profileCopy.info.note} icon={Lock}>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {[
            [profileCopy.info.gender, GENDER_LABELS[user?.gender] || user?.gender, UserRound],
            [profileCopy.info.dob, user?.dob, Cake],
            [profileCopy.info.country, user?.country, Globe],
            [profileCopy.info.city, user?.city, MapPin],
            [profileCopy.info.address, user?.address, MapPin],
            [profileCopy.info.phone, user?.phoneNumber, Lock],
          ].map(([label, value, Icon]) => (
            <div key={label} className="flex items-start gap-2">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
                <div className="flex items-center gap-1 text-sm font-semibold text-slate-700">
                  {value || '—'} <Lock className="h-3 w-3 text-slate-300" aria-hidden="true" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Verification + referral */}
      <Section title="Verification" icon={ShieldCheck}>
        <div className={`flex items-center gap-2 rounded-xl px-4 py-3 ${user?.verified ? 'bg-brand-50 text-brand-700' : 'bg-slate-50 text-slate-500'}`}>
          <span className={`h-2.5 w-2.5 rounded-full ${user?.verified ? 'bg-brand-500' : 'bg-slate-300'}`} />
          <span className="text-sm font-semibold">{user?.verified ? 'Verified' : 'Not verified yet'}</span>
          {user?.verified && <ShieldCheck className="ml-auto h-4 w-4" aria-hidden="true" />}
        </div>
        {trust && <div className="mt-4"><TrustBadge trust={trust} size="lg" /></div>}

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{rewardsCopy.referral.yourCode}</p>
          <div className="mt-2 flex items-center gap-2">
            <code data-testid="profile-referral" className="rounded-lg bg-slate-900 px-3 py-1.5 font-mono text-sm font-bold tracking-wider text-white">{rewards.referralCode || '—'}</code>
            <button type="button" onClick={copyReferral} data-testid="profile-referral-copy" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              {copiedRef ? <Check className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />} {copiedRef ? 'Copied' : rewardsCopy.referral.copy}
            </button>
          </div>
        </div>
      </Section>

      {/* Privacy */}
      {!preview && (
        <Section title={profileCopy.privacy.title} subtitle={profileCopy.privacy.subtitle} icon={Settings}>
          <div className="space-y-3">
            {[
              ['discoverable', profileCopy.privacy.discoverable],
              ['showCity', profileCopy.privacy.showCity],
              ['showAge', profileCopy.privacy.showAge],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3">
                <span className="text-sm font-medium text-slate-700">{label}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={Boolean(privacy[key])}
                  onChange={() => togglePrivacy(key)}
                  data-testid={`privacy-${key}`}
                  className="h-5 w-9 cursor-pointer appearance-none rounded-full bg-slate-300 transition checked:bg-brand-500 relative before:absolute before:top-0.5 before:left-0.5 before:h-4 before:w-4 before:rounded-full before:bg-white before:transition checked:before:translate-x-4"
                />
              </label>
            ))}
          </div>
        </Section>
      )}

      {/* Account */}
      {!preview && (
        <Section title={profileCopy.account.title} subtitle={profileCopy.account.subtitle} icon={ShieldAlert}>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={logout} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">{profileCopy.account.signOut}</button>
            <button type="button" onClick={() => setDeleteOpen((o) => !o)} aria-expanded={deleteOpen} data-testid="account-delete-open" className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
              <Trash2 className="h-4 w-4" aria-hidden="true" /> {profileCopy.account.deleteCta}
            </button>
          </div>
          {deleteOpen && (
            <div data-testid="account-delete-panel" className="mt-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-4">
              <p className="text-sm font-semibold text-heading">{profileCopy.account.deleteTitle}</p>
              <p className="mt-1 text-xs text-slate-600">{profileCopy.account.deleteBody}</p>
              <label className="mt-3 block text-xs font-semibold text-slate-500" htmlFor="delete-confirm">{profileCopy.account.confirmLabel}</label>
              <input
                id="delete-confirm"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                data-testid="account-delete-input"
                className="mt-1.5 w-full max-w-xs rounded-xl border border-line px-4 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => { setDeleteOpen(false); setDeleteConfirm('') }} className="rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="button" onClick={doDelete} disabled={deleting} data-testid="account-delete-confirm" className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60">
                  {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />} {profileCopy.account.deleteCta}
                </button>
              </div>
            </div>
          )}
        </Section>
      )}

      {/* Quick links — image-topped cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          [Compass, 'Find new connections', 'Explore strong matches in Discover', '/discover', 'people community'],
          [MessagesSquare, 'Open Messages', 'Chat, calls and read receipts', '/connection', 'friends talking'],
          [ShieldAlert, 'Safety Center', 'Report, block and review status', '/safety', 'city street'],
        ].map(([Icon, title, sub, to, keyword]) => {
          const { src, fallbackSrc } = getImage(keyword, { w: 480, h: 240 })
          return (
            <Link key={to} to={to} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:bg-slate-50">
              <span className="relative block h-24 w-full overflow-hidden bg-slate-100">
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  onError={(e) => { if (fallbackSrc && e.currentTarget.src !== fallbackSrc) e.currentTarget.src = fallbackSrc }}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-brand-700 shadow-sm backdrop-blur"><Icon className="h-4 w-4" aria-hidden="true" /></span>
              </span>
              <span className="block p-4">
                <span className="block text-sm font-bold text-heading">{title}</span>
                <span className="block text-xs text-slate-500">{sub}</span>
              </span>
            </Link>
          )
        })}
      </div>

      <PhotoFilterModal
        photo={pendingPhoto}
        busy={uploading === 'profile'}
        onClose={closeFilter}
        onApply={applyPhotoFilter}
      />
    </div>
  )
}

function CompletenessCard({ completeness }) {
  const { percent, done, total, missing } = completeness
  return (
    <Reveal dir="up" tone="soft">
      <section data-testid="profile-completeness" className="rounded-portal-card border border-line bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-extrabold tracking-tight text-heading">{profileCopy.completeness.title}</h2>
          <span data-testid="completeness-percent" className="text-sm font-extrabold text-brand-700">{percent}%</span>
        </div>
        <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={profileCopy.completeness.title} className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-500">{fill(profileCopy.completeness.body, { done, total })}</p>
        {missing.length > 0 ? (
          <p data-testid="completeness-missing" className="mt-1 text-xs text-slate-400">{fill(profileCopy.completeness.missing, { list: missing.join(', ') })}</p>
        ) : (
          <p className="mt-1 text-xs font-semibold text-brand-700">{profileCopy.completeness.done}</p>
        )}
      </section>
    </Reveal>
  )
}

function AboutCard({ bio: initial, preview, onSaved, toast }) {
  const [value, setValue] = useState(initial)
  const [state, setState] = useState('idle')
  const saved = useRef(initial)
  const timer = useRef(0)

  useEffect(() => { setValue(initial); saved.current = initial }, [initial])

  const onChange = (e) => {
    const next = e.target.value.slice(0, 160)
    setValue(next)
    setState('idle')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      if (next === saved.current) return
      setState('saving')
      try {
        await ProfileService.saveBio(next)
        saved.current = next
        onSaved?.(next)
        setState('saved')
        window.setTimeout(() => setState((s) => (s === 'saved' ? 'idle' : s)), 2000)
      } catch {
        setValue(saved.current)
        setState('error')
        toast.error(profileCopy.bio.error)
      }
    }, 700)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <Section
      title={profileCopy.bio.title}
      icon={Sparkles}
      action={<span data-testid="bio-counter" className="text-xs font-semibold text-slate-400">{fill(profileCopy.bio.counter, { n: value.length })}</span>}
    >
      {preview ? (
        <p className="text-sm text-slate-600">{value || profileCopy.bio.empty}</p>
      ) : (
        <>
          <textarea
            value={value}
            onChange={onChange}
            rows={3}
            placeholder={profileCopy.bio.placeholder}
            data-testid="bio-input"
            className="w-full resize-none rounded-2xl border border-line px-4 py-3 text-sm text-slate-700 outline-none focus:border-brand-500"
          />
          <p data-testid="bio-status" className="mt-1 text-xs text-slate-400">
            {state === 'saving' ? profileCopy.bio.saving : state === 'saved' ? profileCopy.bio.saved : ''}
          </p>
        </>
      )}
    </Section>
  )
}
