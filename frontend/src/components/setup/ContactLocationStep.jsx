import { useState } from 'react'
import CountrySelect from '../CountrySelect'
import CitySelect from '../CitySelect'
import CountryCodeSelect from '../CountryCodeSelect'
import { validatePhoneForCountry } from '../../utils/phoneValidation'
import { StepActions } from './StepActions'
import { Home, Phone, Globe2, AlertCircle } from 'lucide-react'

export default function ContactLocationStep({ data, update, goBack, goNext }) {
  const [errors, setErrors] = useState({})
  const [phoneSub, setPhoneSub] = useState(() => (data.phoneNumber || '').replace(/^\+\d+\s*/, ''))
  const [phoneCode, setPhoneCode] = useState(() => {
    const m = (data.phoneNumber || '').match(/^(\+\d+)/)
    return m ? m[1] : '+250'
  })

  const updatePhoneNumber = (code, sub) =>
    update('phoneNumber', sub.trim() ? `${code} ${sub}`.trim() : '')
  const updatePhoneCode = (code) => {
    setPhoneCode(code)
    updatePhoneNumber(code, phoneSub)
  }

  const onCountrySelect = (c) => {
    if (c.phoneCode) updatePhoneCode(c.phoneCode)
  }

  const validate = () => {
    const e = {}
    if (!data.country.trim()) e.country = 'Required'
    if (!data.city.trim()) e.city = 'Required'
    if (data.phoneNumber && data.phoneNumber.trim()) {
      const ph = validatePhoneForCountry(data.phoneNumber, data.country, phoneCode)
      if (!ph.valid) e.phoneNumber = ph.message
    }
    return e
  }

  const submit = (e) => {
    e.preventDefault()
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) return
    goNext()
  }

  const hasError = !!(errors.country || errors.city || errors.phoneNumber)

  return (
    <form onSubmit={submit} noValidate>
      {hasError && (
        <div key={Object.values(errors)[0]} className="lg-status error rd-banner" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{Object.values(errors)[0]}</span>
        </div>
      )}

      <div className="rd-step__content">
        <div className="rd-stagger">
          <div className="lg-grid">
            <div>
              <label className="lg-label">Nationality <span className="font-normal normal-case tracking-normal text-[var(--mute)]">(optional)</span></label>
              <div className="lg-location">
                <CountrySelect
                  value={data.nationality}
                  onChange={(v) => update('nationality', v)}
                  placeholder="Select your nationality..."
                />
              </div>
            </div>

            <div>
              <label className="lg-label">Country</label>
              <div className={`lg-location ${errors.country ? 'invalid' : ''}`}>
                <CountrySelect
                  value={data.country}
                  onChange={(v) => update('country', v)}
                  onSelect={onCountrySelect}
                  error={errors.country}
                />
              </div>
              {errors.country && <p className="lg-error"><AlertCircle size={13} aria-hidden="true" /> {errors.country}</p>}
            </div>
          </div>

          <div className="mt-3">
            <label className="lg-label">City</label>
            <div className={`lg-location ${errors.city ? 'invalid' : ''}`}>
              <CitySelect value={data.city} country={data.country} onChange={(v) => update('city', v)} error={errors.city} />
            </div>
            {errors.city && <p className="lg-error"><AlertCircle size={13} aria-hidden="true" /> {errors.city}</p>}
          </div>

          <div className="mt-3">
            <label className="lg-label" htmlFor="setup-address">Address <span className="font-normal normal-case tracking-normal text-[var(--mute)]">(optional — never shared publicly)</span></label>
            <div className="lg-field">
              <Home className="lg-field-icon" aria-hidden="true" />
              <input
                id="setup-address"
                value={data.address}
                onChange={(e) => update('address', e.target.value)}
                placeholder="General address"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="lg-label" htmlFor="setup-phone">Phone Number <span className="font-normal normal-case tracking-normal text-[var(--mute)]">(optional — auto-filled from country)</span></label>
            <div className="lg-grid">
              <div className="lg-location">
                <CountryCodeSelect value={phoneCode} onChange={updatePhoneCode} />
              </div>
              <div className={`lg-field ${errors.phoneNumber ? 'invalid' : ''}`}>
                <Phone className="lg-field-icon" aria-hidden="true" />
                <input
                  id="setup-phone"
                  value={phoneSub}
                  onChange={(e) => { setPhoneSub(e.target.value); updatePhoneNumber(phoneCode, e.target.value) }}
                  placeholder="788 123 456"
                  inputMode="tel"
                  autoComplete="tel-national"
                />
              </div>
            </div>
            {errors.phoneNumber && (
              <p className="lg-error"><AlertCircle size={13} aria-hidden="true" /> {errors.phoneNumber}</p>
            )}
          </div>

          <div className="lg-notice">
            <Globe2 size={16} aria-hidden="true" />
            <span>Your exact address and phone stay private. Only your city and country appear on your profile.</span>
          </div>
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Continue" />
      </div>
    </form>
  )
}
