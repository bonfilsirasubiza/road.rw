import { useState } from 'react'
import { UserPlus, Mail, Building2, User, MapPin, MessageSquare } from 'lucide-react'
import Modal from './Modal'
import CountrySelect from './CountrySelect'
import { useToast } from '../context/ToastContext'

export default function CreateAccountModal({
  open,
  onClose,
  accountType, // 'PROVIDER' | 'ORGANISATION_AGENCY'
  onCreate,
  creating
}) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})

  const typeLabel = accountType === 'PROVIDER' ? 'Provider' : 'Organisation'
  const icon = accountType === 'PROVIDER' ? Building2 : UserPlus

  const reset = () => {
    setName(''); setEmail(''); setUsername(''); setCountry(''); setCity(''); setMessage(''); setErrors({})
  }

  const close = () => { reset(); onClose() }

  const validate = () => {
    const e = {}
    if (!name.trim()) e.name = 'Name is required'
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = 'Enter a valid email'
    if (username && !/^[a-zA-Z0-9_.]{3,30}$/.test(username)) e.username = '3-30 characters (letters, numbers, _ or .)'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return
    await onCreate({
      accountType,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      username: username.trim() || undefined,
      country: country || undefined,
      city: city.trim() || undefined,
      message: message.trim() || undefined
    })
  }

  return (
    <Modal open={open} onClose={close} size="lg" title={`New ${typeLabel} account`}
      description={`Create a ${typeLabel.toLowerCase()} account and email the owner their sign-in credentials.`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400">
              <Building2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`${typeLabel} name`}
              className={`input-dark w-full pl-11 ${errors.name ? 'border-red-400' : ''}`} />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400">
              <Mail className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address"
              className={`input-dark w-full pl-11 ${errors.email ? 'border-red-400' : ''}`} />
            {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400">
              <User className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username (optional)"
              className={`input-dark w-full pl-11 ${errors.username ? 'border-red-400' : ''}`} />
            {errors.username && <p className="mt-1 text-xs text-red-500">{errors.username}</p>}
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400">
              <MapPin className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <CountrySelect value={country} onChange={setCountry} placeholder="Country (optional)" />
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-slate-400">
              <MapPin className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (optional)"
              className="input-dark w-full pl-11" />
          </div>
        </div>

        <div className="relative">
          <span className="pointer-events-none absolute top-3 left-0 flex w-11 items-center justify-center text-slate-400">
            <MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </span>
          <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Welcome message to include in the email (optional)"
            className="input-dark w-full pl-11 resize-none" />
        </div>

        <p className="text-xs text-slate-500">
          The account is activated immediately and a temporary password is emailed to the owner. The action is recorded in the audit log.
        </p>

        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={close} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={creating} className="btn-primary flex items-center gap-2">
            <UserPlus size={16} />
            {creating ? 'Creating…' : `Create & send email`}
          </button>
        </div>
      </form>
    </Modal>
  )
}