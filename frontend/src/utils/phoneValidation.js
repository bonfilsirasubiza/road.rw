const DIGITS = (s) => (s || '').replace(/[+\s\-().]/g, '')

const normalizeName = (s) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

function stripInternationalPrefix(ds) {
  if (ds.startsWith('00')) return ds.slice(2)
  return ds
}

const RULES = {
  Rwanda: {
    re: /^(?:250)?0?7[2389]\d{7}$/,
    message: 'Enter a valid Rwandan mobile number — starts with 078, 072, 073 or 079 (e.g. +250 788 123 456 or 0733 223 238).',
  },
  Burundi: {
    re: /^(?:257)?0?[2679]\d{7}$/,
    message: 'Enter a valid Burundian number (e.g. +257 79 123 456).',
  },
  Kenya: {
    re: /^(?:254)?0?[17]\d{8}$/,
    message: 'Enter a valid Kenyan number (e.g. +254 712 345 678).',
  },
  Tanzania: {
    re: /^(?:255)?0?[67]\d{8}$/,
    message: 'Enter a valid Tanzanian number (e.g. +255 712 345 678).',
  },
  Uganda: {
    re: /^(?:256)?0?7\d{8}$/,
    message: 'Enter a valid Ugandan number (e.g. +256 772 345 678).',
  },
  'Congo - Kinshasa': {
    re: /^(?:243)?0?[89]\d{8}$/,
    message: 'Enter a valid DRC number (e.g. +243 972 345 678).',
  },
  'DR Congo': {
    re: /^(?:243)?0?[89]\d{8}$/,
    message: 'Enter a valid DRC number (e.g. +243 972 345 678).',
  },
  Ethiopia: {
    re: /^(?:251)?0?9\d{8}$/,
    message: 'Enter a valid Ethiopian number (e.g. +251 912 345 678).',
  },
  Nigeria: {
    re: /^(?:234)?0?[789]\d{9}$/,
    message: 'Enter a valid Nigerian number (e.g. +234 803 123 4567).',
  },
  Ghana: {
    re: /^(?:233)?0?[2457]\d{8}$/,
    message: 'Enter a valid Ghanaian number (e.g. +233 24 123 4567).',
  },
  'South Africa': {
    re: /^(?:27)?0?[6-8]\d{8}$/,
    message: 'Enter a valid South African number (e.g. +27 82 123 4567).',
  },
  Zambia: {
    re: /^(?:260)?0?[679]\d{8}$/,
    message: 'Enter a valid Zambian number (e.g. +260 977 123 456).',
  },
  Malawi: {
    re: /^(?:265)?0?[189]\d{7,8}$/,
    message: 'Enter a valid Malawian number (e.g. +265 881 123 456).',
  },
  Zimbabwe: {
    re: /^(?:263)?0?7[3-9]\d{7}$/,
    message: 'Enter a valid Zimbabwean number (e.g. +263 77 123 4567).',
  },
  Somalia: {
    re: /^(?:252)?[67]\d{8}$/,
    message: 'Enter a valid Somali number (e.g. +252 61 234 5678).',
  },
  'South Sudan': {
    re: /^(?:211)?0?[17]\d{8}$/,
    message: 'Enter a valid South Sudanese number (e.g. +211 912 345 678).',
  },
  Egypt: {
    re: /^(?:20)?1[0-9]\d{8}$/,
    message: 'Enter a valid Egyptian number (e.g. +20 100 123 4567).',
  },
  Morocco: {
    re: /^(?:212)?0?[5678]\d{8}$/,
    message: 'Enter a valid Moroccan number (e.g. +212 612 345 678).',
  },
  Tunisia: {
    re: /^(?:216)?[2459]\d{7}$/,
    message: 'Enter a valid Tunisian number (e.g. +216 22 123 456).',
  },
  Algeria: {
    re: /^(?:213)?0?[567]\d{8}$/,
    message: 'Enter a valid Algerian number (e.g. +213 550 123 456).',
  },
  Senegal: {
    re: /^(?:221)?\d{9}$/,
    message: 'Enter a valid Senegalese number (e.g. +221 77 123 4567).',
  },
  Cameroon: {
    re: /^(?:237)?[2679]\d{7}$/,
    message: 'Enter a valid Cameroonian number (e.g. +237 677 123 456).',
  },
  'Ivory Coast': {
    re: /^(?:225)?0[157]\d{8}$/,
    message: 'Enter a valid Ivorian number (e.g. +225 07 45 123 456).',
  },
  'Cote D\u2019Ivoire': {
    re: /^(?:225)?0[157]\d{8}$/,
    message: 'Enter a valid Ivorian number (e.g. +225 07 45 123 456).',
  },
  Mali: {
    re: /^(?:223)?0?[26]\d{7}$/,
    message: 'Enter a valid Malian number (e.g. +223 70 12 34 56).',
  },
  Niger: {
    re: /^(?:227)?0?[9]\d{7}$/,
    message: 'Enter a valid Nigerien number (e.g. +227 90 12 34 56).',
  },
  'Burkina Faso': {
    re: /^(?:226)?0?[567]\d{7}$/,
    message: 'Enter a valid Burkinabé number (e.g. +226 70 12 34 56).',
  },
  France: {
    re: /^(?:33)?0?[1-9]\d{8}$/,
    message: 'Enter a valid French number (e.g. +33 6 12 34 56 78).',
  },
  'United Kingdom': {
    re: /^(?:44)?0?[17]\d{8,9}$/,
    message: 'Enter a valid UK number (e.g. +44 7700 900123).',
  },
  'United States': {
    re: /^(?:1)?[2-9]\d{9}$/,
    message: 'Enter a valid US number (e.g. +1 202 555 0100).',
  },
  Canada: {
    re: /^(?:1)?[2-9]\d{9}$/,
    message: 'Enter a valid Canadian number (e.g. +1 416 555 0100).',
  },
  Germany: {
    re: /^(?:49)?0?[1-9]\d{7,10}$/,
    message: 'Enter a valid German number (e.g. +49 151 23456789).',
  },
  Belgium: {
    re: /^(?:32)?0?[1-9]\d{7}$/,
    message: 'Enter a valid Belgian number (e.g. +32 470 12 34 56).',
  },
  Netherlands: {
    re: /^(?:31)?0?6\d{8}$/,
    message: 'Enter a valid Dutch number (e.g. +31 6 1234 5678).',
  },
  India: {
    re: /^(?:91)?0?[6-9]\d{9}$/,
    message: 'Enter a valid Indian number (e.g. +91 98765 43210).',
  },
  China: {
    re: /^(?:86)?1[3-9]\d{9}$/,
    message: 'Enter a valid Chinese number (e.g. +86 138 0013 8000).',
  },
  Australia: {
    re: /^(?:61)?0?4\d{8}$/,
    message: 'Enter a valid Australian number (e.g. +61 412 345 678).',
  },
  'United Arab Emirates': {
    re: /^(?:971)?0?5\d{8}$/,
    message: 'Enter a valid UAE number (e.g. +971 50 123 4567).',
  },
  'Saudi Arabia': {
    re: /^(?:966)?0?5\d{8}$/,
    message: 'Enter a valid Saudi number (e.g. +966 55 123 4567).',
  },
  Qatar: {
    re: /^(?:974)?[3-7]\d{7}$/,
    message: 'Enter a valid Qatari number (e.g. +974 5512 3456).',
  },
  Turkey: {
    re: /^(?:90)?0?5\d{9}$/,
    message: 'Enter a valid Turkish number (e.g. +90 532 123 4567).',
  },
}

const FALLBACK = /^[1-9]\d{6,14}$/

const RULE_BY_NAME = new Map(
  Object.entries(RULES).map(([name, rule]) => [normalizeName(name), rule])
)

export function validatePhoneForCountry(raw, countryName, countryCode) {
  const cleaned = stripInternationalPrefix(DIGITS(raw))
  if (!cleaned) {
    return { valid: false, message: 'Enter your phone number.' }
  }
  const rule = RULE_BY_NAME.get(normalizeName(countryName))
  if (!rule) {
    return {
      valid: FALLBACK.test(cleaned),
      message: FALLBACK.test(cleaned)
        ? ''
        : countryCode
          ? `Enter a valid international number for ${countryCode} (e.g. +${countryCode.replace(/^\+/, '')} 123 456 789).`
          : 'Enter a valid phone number.'
    }
  }
  if (!rule.re.test(cleaned)) {
    return { valid: false, message: rule.message }
  }
  return { valid: true, message: '' }
}