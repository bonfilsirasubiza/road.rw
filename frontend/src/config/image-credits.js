/**
 * Credits for the curated Unsplash photos referenced by src/config/images.js.
 *
 * The footer byline shown on the Discover page is `PHOTOS_BYLINE`; per-photo
 * names are available through `creditFor(id)` when a section wants them.
 */
export const PHOTOS_BYLINE = 'Photos: Unsplash'

export const IMAGE_CREDITS = {
  '1559769697-23e044c5e0e5': { name: 'Silhouette of couple', author: 'Anastasia Sklyar' },
  '1548741954-4c3c8d7036cd': { name: 'Couple on a field during golden hour', author: null },
  '1748121230086-8cb200d71136': { name: 'Two people facing each other under soft light', author: null },
  '1755705152604-af6804fb8932': { name: 'A group of friends laughing together outdoors', author: 'Ufoma Ojo' },
  '1758275557348-23950a3ddeae': { name: 'Group of friends taking a selfie outdoors', author: 'Vitaly Gariev' },
  '1758272134003-0f032d92849b': { name: 'A diverse group of friends taking a selfie outdoors', author: 'Vitaly Gariev' },
  '1772724317387-7e763804b637': { name: 'Three friends laughing together outdoors', author: null },
  '1753351055710-2340132e3edd': { name: 'Friends chat and enjoy coffee at a cafe', author: 'Vitaly Gariev' },
  '1758525225816-8dd1901ef6ec': { name: 'Two women laughing at a cafe table', author: 'Vitaly Gariev' },
  '1773777363893-e03102ae46e2': { name: 'Two women smiling and talking at a table', author: 'Praise Judah' },
  '1782380579087-8f5f86badcb3': { name: 'Hikers on a mountain trail in Theth, Albania', author: 'Severin Demchuk' },
  '1760716448640-7fef65d870b6': { name: 'Hiker with backpack before a sunlit mountain landscape', author: null },
  '1768742893706-cc70c231ff10': { name: 'Man with walking stick on a mountain trail', author: null },
  '1654252548568-5e44267b2ffb': { name: 'A lake with a mountain in the background', author: 'Till Daling' },
  '1697616509752-f9ee4682cb41': { name: 'A view of a lake surrounded by mountains', author: null },
  '1469474968028-56623f02e42e': { name: 'Mountain range at sunset', author: null },
  '1506905925346-21bda4d32df4': { name: 'Mountain peak under a clear sky', author: null },
  '1768053920421-19b1167faf7c': { name: 'Concert crowd illuminated by vibrant stage lights', author: 'Nicolás Flor' },
  '1603190287605-e6ade32fa852': { name: 'People raising their hands at a concert', author: 'Tijs van Leur' },
  '1762788109877-3625c33f2ba6': { name: 'Crowd at a concert with hands up', author: null },
  '1729089714501-69dc75883944': { name: 'A crowd of people at a concert raising their hands', author: 'Bennie Bates' },
  '1522202176988-66273c2fd55f': { name: 'Two women collaborating on laptops', author: 'Brooke Cagle' },
  '1517694712202-14dd9538aa97': { name: 'Person writing code on a laptop', author: 'Christopher Gower' },
  '1555066931-4365d14bab8c': { name: 'Close-up of code on a screen', author: null },
  '1547658719-da2b51169166': { name: 'Source code on a monitor', author: null },
  '1519389950473-47ba0277781c': { name: 'Laptop computer on a desk', author: null },
  '1481627834876-b7833e8f5570': { name: 'Stack of books', author: 'Patrick Tomasso' },
  '1543248939-4296e1fea89b': { name: 'Books on a shelf', author: 'Vladimir Mokry' },
  '1515187029135-18ee286d815b': { name: 'Group working together with laptops', author: null },
  '1664993101841-036f189719b6': { name: 'Jollof rice in a white dish with grilled fish', author: "Keesha's Kitchen" },
  '1665556899022-9761f95769e5': { name: 'Plate of Nigerian food', author: "Keesha's Kitchen" },
  '1665332195309-9d75071138f0': { name: 'Jollof rice with grilled fish dinner', author: "Keesha's Kitchen" },
  '1539966903171-89770f33f468': { name: 'People jogging', author: null },
  '1777911045377-ca7a2b041ab2': { name: "Runner's legs in motion on a track", author: null },
  '1519501025264-65ba15a82390': { name: 'Aerial view of an urban skyline', author: null },
  '1576088866135-d15144bde921': { name: 'Aerial photography of an urban city skyline', author: null },
  '1544161515-4ab6ce6db874': { name: 'Spa stones and candles', author: null },
  '1519823551278-64ac92734fb1': { name: 'Wellness and relaxation setup', author: null },
  '1494790108377-be9c29b29330': { name: 'Smiling portrait of a woman', author: null },
  '1507003211169-0a1dd7228f2d': { name: 'Portrait of a man', author: null },
  '1500648767791-00dcc994a43e': { name: 'Portrait of a young man', author: null },
  '1472099645785-5658abf4ff4e': { name: 'Portrait of a smiling man', author: null },
  '1521119989659-a83eee488004': { name: 'Portrait of a woman', author: null },
  '1497316730643-415fac54a2af': { name: 'Portrait of a woman smiling', author: null },
  '1531123897727-8f129e1688ce': { name: 'Portrait of a man', author: null },
}

/** Returns the credit entry for a photo id, or null when unknown. */
export function creditFor(id) {
  return IMAGE_CREDITS[id] || null
}

/** All ids currently credited — used by tests to guarantee coverage. */
export function creditedIds() {
  return Object.keys(IMAGE_CREDITS)
}