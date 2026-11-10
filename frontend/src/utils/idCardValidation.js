const CLEAN = (s) => (s || '').replace(/[^A-Za-z0-9]/g, '')
const DIGITS = (s) => (s || '').replace(/[^0-9]/g, '')

const normalizeName = (s) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

const ID_RULES = {
  Rwanda: { re: /^\d{16}$/, hint: '16-digit National ID' },
  Burundi: { re: /^\d{10,16}$/, hint: 'National ID (10-16 digits)' },
  Kenya: { re: /^\d{7,8}$/, hint: 'National ID (7-8 digits, e.g. 29414086)' },
  Tanzania: { re: /^\d{15,20}$/, hint: 'NIDA number (15-20 digits)' },
  Uganda: { re: /^\d{14}$/, hint: 'National ID (14 digits)' },
  'Congo - Kinshasa': { re: /^\d{10,15}$/, hint: 'National ID (10-15 digits)' },
  'DR Congo': { re: /^\d{10,15}$/, hint: 'National ID (10-15 digits)' },
  Ethiopia: { re: /^\d{10,16}$/, hint: 'National ID (10-16 digits)' },
  Nigeria: { re: /^\d{11}$/, hint: 'NIN (11 digits)' },
  Ghana: { re: /^\d{10}$|^\d{15}$/, hint: 'Ghana Card (15 digits) or legacy ID (10 digits)' },
  'South Africa': { re: /^\d{13}$/, hint: 'ID number (13 digits)' },
  Zambia: { re: /^[A-Za-z0-9]{6,14}$/, hint: 'NRC (letters and digits, 6-14 characters)' },
  Malawi: { re: /^\d{7}$|^\d{12,14}$/, hint: 'National ID (7 or 12-14 digits)' },
  Zimbabwe: { re: /^\d{13,14}$/, hint: 'National ID (13-14 digits)' },
  Somalia: { re: /^\d{10,15}$/, hint: 'National ID (10-15 digits)' },
  'South Sudan': { re: /^\d{9,14}$/, hint: 'National ID (9-14 digits)' },
  Egypt: { re: /^\d{14}$/, hint: 'National ID (14 digits)' },
  Morocco: { re: /^[A-Z]{1,2}\d{5,6}$/i, hint: 'CIN, e.g. AB123456' },
  Tunisia: { re: /^\d{8}$/, hint: 'CIN (8 digits)' },
  Algeria: { re: /^\d{18}$/, hint: 'NIN (18 digits)' },
  Senegal: { re: /^\d{10,14}$/, hint: 'CIN (10-14 digits)' },
  Cameroon: { re: /^\d{9,11}$/, hint: 'CNI (9-11 digits)' },
  'Ivory Coast': { re: /^\d{16}$/, hint: 'CNI (16 digits)' },
  'Cote D\u2019Ivoire': { re: /^\d{16}$/, hint: 'CNI (16 digits)' },
  Mali: { re: /^\d{8,12}$/, hint: 'CNIE (8-12 digits)' },
  Niger: { re: /^\d{12,13}$/, hint: 'CNI (12-13 digits)' },
  'Burkina Faso': { re: /^\d{14}$|^\d{16}$/, hint: 'CNIB (14-16 digits)' },
  France: { re: /^(?:[12])?\d{13,15}$/, hint: 'INSEE number (15 digits), e.g. 295128910012345' },
  'United Kingdom': { re: /^[A-Z]{2}\d{6}[A-Z]$/i, hint: 'National Insurance number, e.g. QQ123456C' },
  'United States': {
    re: /^\d{9}$/,
    hint: 'SSN (9 digits)',
    extra: (d) => !/^(000|666|9\d\d)/.test(d) && d.slice(3, 5) !== '00' && d.slice(5, 9) !== '0000'
  },
  Canada: { re: /^\d{9}$/, hint: 'SIN (9 digits)' },
  Germany: { re: /^[A-Z0-9]{9}$/i, hint: 'Personalausweisnummer (9 characters)' },
  Belgium: { re: /^\d{11}$/, hint: 'National register number (11 digits)' },
  Netherlands: { re: /^\d{9}$/, hint: 'BSN (9 digits)' },
  India: { re: /^(?:\d{12})$/, hint: 'Aadhaar (12 digits)' },
  China: { re: /^\d{15}$|^\d{17}[\dXx]$/, hint: 'Identity card (18 digits, or legacy 15)' },
  Australia: { re: /^\d{9,10}$/, hint: 'Passport or Medicare number (9-10 digits)' },
  'United Arab Emirates': { re: /^\d{11}$|^\d{15}$/, hint: 'Emirates ID (15 digits)' },
  'Saudi Arabia': { re: /^\d{10}$/, hint: 'National ID or Iqama (10 digits)' },
  Qatar: { re: /^\d{11}$/, hint: 'QID (11 digits)' },
  Turkey: { re: /^\d{11}$/, hint: 'TC Kimlik (11 digits)' },
}

const RULE_BY_NAME = new Map(
  Object.entries(ID_RULES).map(([name, rule]) => [normalizeName(name), rule])
)

const PASSPORT_RE = /^[A-Z0-9]{5,12}$/
const LICENCE_RE = /^[A-Z0-9-]{3,20}$/

/**
 * Validate the number against the document that was actually chosen. National
 * IDs use the country rule set; passports and licences have their own shapes.
 */
export function validateDocumentForCountry(raw, countryName, documentType = 'NATIONAL_ID') {
  const cleaned = CLEAN(raw)
  if (!cleaned) {
    return { valid: false, message: 'Enter the number printed on your identity document.' }
  }
  if (documentType === 'PASSPORT') {
    if (!PASSPORT_RE.test(cleaned.toUpperCase())) {
      return { valid: false, message: 'Enter the 5-12 character passport number.' }
    }
    return { valid: true, message: '' }
  }
  if (documentType === 'DRIVERS_LICENSE' || documentType === 'STATE_ID') {
    if (!LICENCE_RE.test(cleaned.toUpperCase())) {
      return { valid: false, message: 'Enter a valid licence or state ID number.' }
    }
    return { valid: true, message: '' }
  }
  return validateIdForCountry(raw, countryName)
}

export function validateIdForCountry(raw, countryName) {
  const cleaned = CLEAN(raw)
  if (!cleaned) {
    return { valid: false, message: 'Enter your national ID number.' }
  }
  const rule = RULE_BY_NAME.get(normalizeName(countryName))
  if (!rule) {
    if (cleaned.length < 5 || cleaned.length > 50) {
      return { valid: false, message: 'Identity card number must be 5-50 characters.' }
    }
    return { valid: true, message: '' }
  }
  const digits = DIGITS(cleaned)
  const passed = ((rule.re.test(cleaned) || (digits && rule.re.test(digits))) && (!rule.extra || rule.extra(digits || cleaned)))
  if (!passed) {
    return { valid: false, message: `Enter a valid ${countryName} national ID. ${rule.hint}.` }
  }
  return { valid: true, message: '' }
}