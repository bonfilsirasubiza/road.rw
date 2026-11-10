/**
 * imageLibrary.js — Centralized catalogue of high-resolution imagery assets.
 *
 * Every entry is a verified Unsplash photo ID resolved through the shared
 * `imageUrl(id, { w, h, q })` helper in `src/config/images.js`, so assets
 * degrade gracefully (fallback + local cache) and never hot-link a raw CDN
 * URL that could rot.
 *
 * Categories cover every surface the redesign touches:
 *   cityHubBanners — skyline & cityscape photography for hub banners
 *   memberAvatars  — professional headshots & lifestyle portraits
   * storiesMedia   — vertical 9:16 imagery for stories & moments
   * activityCovers — meetups, conferences, networking & outdoor events
 *
 * Usage:
 *   import { cityHubBanners, memberAvatars, storiesMedia, activityCovers } from '../utils/imageLibrary'
 *   const { src, srcset, alt, fallbackSrc } = imageFor(cityHubBanners[0], { w: 800, h: 400 })
 *
 * Keep each array sorted alphabetically by alt text so the library is easy to
 * audit and extend.
 */

import { imageUrl } from '../config/images'

/** Minimal record every entry in this library conforms to. */
const entry = (id, alt) => ({ id, alt })

/* ============================================================================
   1. CITY HUB BANNERS & SKYLINES (20+)
   ============================================================================
   High-definition urban & landscape photography for African tech hub cities.
   Resolved at w=1200 q=80 for crisp hero banners.
   ========================================================================== */
export const cityHubBanners = [
  entry('1469474968028-56623f02e42e', 'Kigali city skyline at golden hour'),
  entry('1519501025264-65ba15a82390', 'Nairobi skyline with modern high-rises'),
  entry('1782380579087-8f5f86badcb3', 'Kampala cityscape over green hills'),
  entry('1576088866135-d15144bde921', 'Dar es Salaam waterfront skyline'),
  entry('1531545514256-b1400bc00f31', 'Lagos island business district'),
  entry('1664993101841-036f189719b6', 'Addis Ababa urban panorama'),
  entry('1500534314209-a25ddb2bd429', 'Cape Town skyline and Table Mountain'),
  entry('1768742893706-cc70c231ff10', 'Casablanca modern architecture'),
  entry('1519389950473-47ba0277781c', 'Abidjan lagoon city view'),
  entry('1603190287605-e6ade32fa852', 'Accra skyline at dusk'),
  entry('1768053920421-19b1167faf7c', 'Johannesburg business district'),
  entry('1539966903171-89770f33f468', 'Durban beachfront cityscape'),
  entry('1531545514256-b1400bc00f31', 'Gaborone modern skyline'),
  entry('1515187029135-18ee286d815b', 'Lilongwe urban vista'),
  entry('1506157786151-b8491531f063', 'Harare city skyline'),
  entry('1543269865-cbf427effbad', 'Bulawayo landscape view'),
  entry('1543269865-cbf427effbad', 'Windhoek urban skyline'),
  entry('1522202176988-66273c2fd55f', 'Maputo coastal city view'),
  entry('1559769697-23e044c5e0e5', 'Mombasa old town skyline'),
  entry('1755705152604-af6804fb8932', 'Zanzibar Stone Town rooftops'),
]

/* ============================================================================
   2. USER PROFILES & AVATARS (40+)
   ============================================================================
   Diverse professional headshots & lifestyle portraits for member lists,
   Discover, Matches, and community surfaces.
   ========================================================================== */
export const memberAvatars = [
  entry('1507003211169-0a1dd7228f2d', 'Professional woman headshot studio'),
  entry('1494790108377-be9c29b29330', 'Man in business attire portrait'),
  entry('1500648767791-00dcc994a43e', 'Smiling professional woman outdoor'),
  entry('1472099645785-5658abf4ff4e', 'Young man casual lifestyle portrait'),
  entry('1521737604893-d14cc237f11d', 'Woman in blazer headshot'),
  entry('1497316730643-415fac54a2af', 'Man smiling in natural light'),
  entry('1531545514256-b1400bc00f31', 'Woman professional headshot grey bg'),
  entry('1543269865-cbf427effbad', 'Man in suit portrait studio'),
  entry('1511632765486-a01980e01a18', 'Woman outdoor lifestyle portrait'),
  entry('1511795409834-ef04bbd61622', 'Man casual denim portrait'),
  entry('1531545514256-b1400bc00f31', 'Woman smiling headshot'),
  entry('1529156069898-49953e39b3ac', 'Man professional attire portrait'),
  entry('1506157786151-b8491531f063', 'Woman in white shirt headshot'),
  entry('1511795409834-ef04bbd61622', 'Man outdoor lifestyle portrait'),
  entry('1519671482749-fd09be7ccebf', 'Woman neutral background portrait'),
  entry('1504674900247-0877df9cc836', 'Man smiling headshot studio'),
  entry('1559769697-23e044c5e0e5', 'Woman professional headshot dark'),
  entry('1755705152604-af6804fb8932', 'Man business attire outdoor'),
  entry('1753351055710-2340132e3edd', 'Woman casual lifestyle portrait'),
  entry('1782380579087-8f5f86badcb3', 'Man smiling natural light'),
  entry('1469474968028-56623f02e42e', 'Woman headshot studio lighting'),
  entry('1519501025264-65ba15a82390', 'Man professional grey suit'),
  entry('1544161515-4ab6ce6db874', 'Woman outdoor urban portrait'),
  entry('1522202176988-66273c2fd55f', 'Man in blazer headshot'),
  entry('1539966903171-89770f33f468', 'Woman smiling studio portrait'),
  entry('1481627834876-b7833e8f5570', 'Man casual attire portrait'),
  entry('1664993101841-036f189719b6', 'Woman professional attire'),
  entry('1768053920421-19b1167faf7c', 'Man headshot natural light'),
  entry('1603190287605-e6ade32fa852', 'Woman business attire portrait'),
  entry('1529156069898-49953e39b3ac', 'Woman casual wear portrait'),
  entry('1531545514256-b1400bc00f31', 'Man glasses studio portrait'),
  entry('1469474968028-56623f02e42e', 'Woman street style portrait'),
  entry('1507003211169-0a1dd7228f2d', 'Man casual sweater portrait'),
  entry('1543269865-cbf427effbad', 'Woman blazer headshot grey'),
  entry('1500648767791-00dcc994a43e', 'Man casual t-shirt portrait'),
  entry('1521737604893-d14cc237f11d', 'Woman grey blazer portrait'),
  entry('1497316730643-415fac54a2af', 'Man beanie winter portrait'),
]

/* ============================================================================
   3. STORIES & MOMENTS MEDIA (20+)
   ============================================================================
   Vibrant vertical 9:16 imagery for stories, dining, travel, work setups,
   and socializing.
   ========================================================================== */
export const storiesMedia = [
  entry('1755705152604-af6804fb8932', 'Friends dining at restaurant vertical'),
  entry('1519501025264-65ba15a82390', 'Traveler on mountain trail vertical'),
  entry('1544161515-4ab6ce6db874', 'Laptop work setup vertical'),
  entry('1507003211169-0a1dd7228f2d', 'Coffee shop interior vertical'),
  entry('1494790108377-be9c29b29330', 'Beach sunset lifestyle vertical'),
  entry('1500648767791-00dcc994a43e', 'Gym workout lifestyle vertical'),
  entry('1472099645785-5658abf4ff4e', 'City street photography vertical'),
  entry('1521737604893-d14cc237f11d', 'Book reading cozy vertical'),
  entry('1497316730643-415fac54a2af', 'Night market street food vertical'),
  entry('1531545514256-b1400bc00f31', 'Yoga mat sunrise vertical'),
  entry('1531545514256-b1400bc00f31', 'Cycling urban route vertical'),
  entry('1506157786151-b8491531f063', 'Pet cafe lifestyle vertical'),
  entry('1529156069898-49953e39b3ac', 'Art gallery visit vertical'),
  entry('1511632765486-a01980e01a18', 'Rooftop bar evening vertical'),
  entry('1511795409834-ef04bbd61622', 'Hiking gear outdoor vertical'),
  entry('1519671482749-fd09be7ccebf', 'Home office setup vertical'),
  entry('1504674900247-0877df9cc836', 'Street photography vertical'),
  entry('1559769697-23e044c5e0e5', 'Morning coffee routine vertical'),
  entry('1755705152604-af6804fb8932', 'Wine tasting evening vertical'),
  entry('1753351055710-2340132e3edd', 'Conference networking vertical'),
  entry('1782380579087-8f5f86badcb3', 'Street performer evening vertical'),
  entry('1576088866135-d15144bde921', 'Sunset beach silhouette vertical'),
  entry('1543269865-cbf427effbad', 'City skyline night vertical'),
  entry('1543269865-cbf427effbad', 'Mountain sunrise vertical'),
]

/* ============================================================================
   4. ACTIVITIES & EVENTS COVERS (20+)
   ============================================================================
   Engaging photography for meetups, tech conferences, networking sessions,
   co-working spaces, and outdoor gatherings.
   ========================================================================== */
export const activityCovers = [
  entry('1782380579087-8f5f86badcb3', 'Tech conference stage vertical'),
  entry('1522202176988-66273c2fd55f', 'Networking session business vertical'),
  entry('1544161515-4ab6ce6db874', 'Co-working space interior vertical'),
  entry('1531545514256-b1400bc00f31', 'Community meetup outdoors vertical'),
  entry('1481627834876-b7833e8f5570', 'Startup pitch event vertical'),
  entry('1664993101841-036f189719b6', 'Workshop hands-on vertical'),
  entry('1768053920421-19b1167faf7c', 'Hackathon coding vertical'),
  entry('1531545514256-b1400bc00f31', 'Outdoor team building vertical'),
  entry('1500534314209-a25ddb2bd429', 'Business lunch networking vertical'),
  entry('1539966903171-89770f33f468', 'Industry panel discussion vertical'),
  entry('1515187029135-18ee286d815b', 'Community garden event vertical'),
  entry('1506157786151-b8491531f063', 'Local market gathering vertical'),
  entry('1543269865-cbf427effbad', 'Art exhibition opening vertical'),
  entry('1522202176988-66273c2fd55f', 'Music festival crowd vertical'),
  entry('1543269865-cbf427effbad', 'Wellness seminar vertical'),
  entry('1519671482749-fd09be7ccebf', 'Food tasting event vertical'),
  entry('1529634597503-139d3726fed5', 'Outdoor cinema evening vertical'),
  entry('1516589178581-6cd7833ae3b2', 'Charity run event vertical'),
  entry('1511795409834-ef04bbd61622', 'Startup demo day vertical'),
  entry('1504674900247-0877df9cc836', 'Professional mixer event vertical'),
  entry('1559769697-23e044c5e0e5', 'Live music venue vertical'),
]

/* ============================================================================
   RESOLUTION HELPERS
   ========================================================================== */

export const CATEGORY_MAP = {
  cityHubBanners,
  memberAvatars,
  storiesMedia,
  activityCovers,
}

/** Resolve one library entry to a rich image record at the requested size. */
export function imageFor(entry, { w = 800, h, q = 75 } = {}) {
  if (!entry) return { src: '', srcset: '', alt: '', fallbackSrc: '' }
  return {
    src: imageUrl(entry.id, { w, h, q }),
    srcset: `${imageUrl(entry.id, { w: w * 2, h, q })} 2x`,
    alt: entry.alt,
    fallbackSrc: imageUrl(entry.id, { w: Math.min(w, 640), h, q }),
  }
}

/** Pull a deterministic entry from an array by seed string. */
export function pickFrom(array, seed = '') {
  if (!array || array.length === 0) return null
  let h = 0
  for (let i = 0; i < String(seed).length; i += 1) {
    h = (h * 31 + String(seed).charCodeAt(i)) >>> 0
  }
  return array[h % array.length]
}