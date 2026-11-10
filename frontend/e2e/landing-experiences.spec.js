import { test, expect } from '@playwright/test'

/**
 * Measured acceptance for the public experiences catalogue and the About stats.
 *
 * Nothing here is asserted by reading source: every check runs in a real browser
 * at 1440x900 and 1280x720, reads computed styles and bounding boxes, and fails
 * on the measured numbers. Screenshots of each surface are written to
 * `e2e/screenshots/`.
 */

const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
]

const SAMPLE_LIMIT = 6 // first page of the grid
const CARD_MAX_W = 340
const CARD_MAX_H = 400
const NAV_GAP_MAX = 48

/** The catalogue must be deterministic without a backend: an empty live listing
 *  set makes the sample catalogue fill the grid. */
async function stubApi(page) {
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ status: 401, json: { message: 'unauthorized' } })
      if (path.includes('/listings')) return route.fulfill({ json: [] })
      return route.fulfill({ json: {} })
    },
  )
}

async function openCatalog(page) {
  await page.goto('/exprience/browse')
  await page.waitForSelector('[data-experience-card]', { timeout: 20_000 })
  await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))
  // Wait until the navbar and the first heading stop moving, so the nav→heading
  // gap is measured after entrance animations settle (avoids cold-start flake).
  await page.waitForFunction(() => {
    const nav = document.querySelector('.rnet-nav')
    const h1 = document.querySelector('main h1')
    if (!nav || !h1) return false
    const key = `${Math.round(nav.getBoundingClientRect().bottom)}:${Math.round(h1.getBoundingClientRect().top)}`
    const w = window
    if (w.__gapKey !== key) {
      w.__gapKey = key
      w.__gapN = 0
      return false
    }
    w.__gapN = (w.__gapN || 0) + 1
    return w.__gapN >= 6
  })
}

/** Computed font-size (px, number) of the first element for each test id. */
async function fontSizes(scope, map) {
  const out = {}
  for (const [label, testid] of Object.entries(map)) {
    out[label] = await scope
      .getByTestId(testid)
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  }
  return out
}

test.describe('experiences catalogue — measured', () => {
  for (const vp of VIEWPORTS) {
    test(`grid, white surface and nav gap @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await stubApi(page)
      await openCatalog(page)

      const cards = page.locator('[data-experience-card]')

      // (a) exactly six cards on first load, all the same size, within limits.
      await expect(cards).toHaveCount(SAMPLE_LIMIT)
      const boxes = await cards.evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect()
          return { w: Math.round(r.width), h: Math.round(r.height) }
        }),
      )
      boxes.forEach((b, i) => {
        expect(b.w, `card ${i} width ${b.w}px`).toBeLessThanOrEqual(CARD_MAX_W)
        expect(b.h, `card ${i} height ${b.h}px`).toBeLessThanOrEqual(CARD_MAX_H)
      })
      const widths = [...new Set(boxes.map((b) => b.w))]
      const heights = [...new Set(boxes.map((b) => b.h))]
      expect(widths, `card widths differ: ${widths}`).toHaveLength(1)
      expect(heights, `card heights differ: ${heights}`).toHaveLength(1)

      // (b) body, main and every top-level section are pure white; nothing large
      //     is red-filled (small buttons/badges are allowed accents).
      const surface = await page.evaluate(() => {
        const isWhite = (rgb) => rgb === 'rgb(255, 255, 255)'
        const isRed = (rgb) => {
          const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
          if (!m) return false
          const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])]
          return r > 180 && g < 90 && b < 90
        }
        const exempt = (el) => Boolean(el.closest('button, a, [role="button"], [data-allow-red]'))
        const bigRed = []
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect()
          if (r.width < 300 || r.height < 120) continue
          const bg = getComputedStyle(el).backgroundColor
          if (isRed(bg) && !exempt(el)) {
            bigRed.push({ tag: el.tagName, cls: String(el.className).slice(0, 70), bg, w: Math.round(r.width), h: Math.round(r.height) })
          }
        }
        const main = document.querySelector('main')
        return {
          body: getComputedStyle(document.body).backgroundColor,
          main: main ? getComputedStyle(main).backgroundColor : null,
          sections: [...document.querySelectorAll('main > section')].map((s) => getComputedStyle(s).backgroundColor),
          root: getComputedStyle(document.querySelector('.rnet-landing')).backgroundColor,
          bigRed,
        }
      })
      expect(surface.body, `body bg ${surface.body}`).toBe('rgb(255, 255, 255)')
      expect(surface.main, `main bg ${surface.main}`).toBe('rgb(255, 255, 255)')
      expect(surface.sections.length, 'expected top-level sections on the page').toBeGreaterThan(0)
      surface.sections.forEach((bg, i) => expect(bg, `section ${i} bg ${bg}`).toBe('rgb(255, 255, 255)'))
      expect(surface.bigRed, `large red backgrounds: ${JSON.stringify(surface.bigRed)}`).toEqual([])

      // (c) navbar bottom → first heading top is within the allowed gap.
      const gap = await page.evaluate(() => {
        const nav = document.querySelector('.rnet-nav')
        const h1 = document.querySelector('main h1')
        if (!nav || !h1) return null
        return Math.round(h1.getBoundingClientRect().top - nav.getBoundingClientRect().bottom)
      })
      expect(gap, 'could not measure navbar → heading').not.toBeNull()
      expect(gap, `navbar → heading gap ${gap}px`).toBeLessThanOrEqual(NAV_GAP_MAX)
      expect(gap, `navbar → heading gap ${gap}px`).toBeGreaterThanOrEqual(0)

      console.log(
        `[measure][${vp.name}] cards=${boxes.length} cardWidth=${widths[0]} cardHeight=${heights[0]} navGap=${gap} body=${surface.body} main=${surface.main} sections=${surface.sections.join('|')} bigRed=${surface.bigRed.length}`,
      )

      await page.screenshot({ path: `e2e/screenshots/exprience-${vp.name}.png`, fullPage: false })
    })

    test(`search behaviour and view-more @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await stubApi(page)
      await openCatalog(page)

      const cards = page.locator('[data-experience-card]')
      const input = page.locator('input[role="combobox"]')
      const dropdown = page.locator('[role="listbox"]')

      // (d1) focus shows recents/trending suggestions.
      await input.click()
      await expect(dropdown).toBeVisible()
      await expect(dropdown.getByText('Trending now')).toBeVisible()
      await expect(dropdown.getByRole('button', { name: 'Wellness', exact: true })).toBeVisible()

      // (d2) typing filters the grid live and bolds the matched text.
      await input.fill('well')
      await expect(dropdown.locator('mark').first()).toContainText(/well/i)
      await expect(cards).toHaveCount(1)
      const filteredCount = await cards.count()
      expect(filteredCount, 'typing "well" should reduce the grid').toBeLessThan(SAMPLE_LIMIT)
      console.log(`[measure][${vp.name}] searchQuery="well" visibleCards=${filteredCount}`)

      // (d3) Esc closes the suggestion panel.
      await input.press('Escape')
      await expect(dropdown).toBeHidden()

      // (d4) the clear button resets the query and restores the full grid.
      await input.fill('well')
      await page.getByRole('button', { name: 'Clear search' }).click()
      await expect(input).toHaveValue('')
      await expect(cards).toHaveCount(SAMPLE_LIMIT)

      // View more reveals the next page of cards.
      const viewMore = page.getByTestId('experiences-viewmore')
      if (await viewMore.isVisible()) {
        const before = await cards.count()
        await viewMore.getByRole('button').click()
        await expect.poll(() => cards.count()).toBeGreaterThan(before)
      }
    })

    test(`search dropdown — typography and no overflow @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await stubApi(page)
      await page.addInitScript(() => {
        try {
          localStorage.setItem(
            'roadnet:recent-searches',
            JSON.stringify(['Sunset hike', 'Wellness retreat weekend']),
          )
        } catch {
          /* storage unavailable — recents simply won't render */
        }
      })
      await openCatalog(page)

      const input = page.locator('input[role="combobox"]')
      const dropdown = page.getByTestId('search-dropdown')

      // Empty state: recents + trending chips.
      await input.click()
      await expect(dropdown).toBeVisible()
      await expect(dropdown.getByTestId('search-recent-row').first()).toBeVisible()
      const empty = await fontSizes(dropdown, {
        recentRow: 'search-recent-row',
        recentHeading: 'search-heading-recent',
        trendingHeading: 'search-heading-trending',
        trendingChip: 'search-trending-chip',
      })
      await dropdown.screenshot({ path: `e2e/screenshots/search-dropdown-empty-${vp.name}.png` })

      // Typed state: "Search for" row + group heading + suggestion row.
      await input.fill('well')
      await expect(dropdown.getByTestId('search-row-title').first()).toBeVisible()
      const typed = await fontSizes(dropdown, {
        searchForRow: 'search-for-row',
        groupHeading: 'search-group-heading',
        rowTitle: 'search-row-title',
        rowSubtitle: 'search-row-subtitle',
      })

      const suggestionRows = await dropdown.locator('[data-testid="search-row-title"]').count()
      const boldMatch = (await dropdown.locator('mark').first().textContent()) || ''
      const rowHeight = await dropdown
        .locator('[data-testid="search-row-title"]')
        .first()
        .evaluate((el) => Math.round(el.closest('button').getBoundingClientRect().height))

      const overflow = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="search-dropdown"]')
        const rect = el.getBoundingClientRect()
        return {
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          bottom: Math.round(rect.bottom),
          viewport: window.innerHeight,
          overflowY: getComputedStyle(el).overflowY,
        }
      })
      await dropdown.screenshot({ path: `e2e/screenshots/search-dropdown-typed-${vp.name}.png` })

      console.log(
        `[measure][${vp.name}] dropdown empty=${JSON.stringify(empty)} typed=${JSON.stringify(typed)} rowHeight=${rowHeight} rows=${suggestionRows} boldMatch="${boldMatch.trim()}" scroll=${overflow.scrollHeight}/${overflow.clientHeight} overflowY=${overflow.overflowY} bottom=${overflow.bottom}/${overflow.viewport}`,
      )

      // Typography targets.
      expect(empty.recentRow, 'recent row font-size').toBe(13)
      expect(empty.recentHeading, 'recent heading font-size').toBe(11)
      expect(empty.trendingHeading, 'trending heading font-size').toBe(11)
      expect(empty.trendingChip, 'trending chip font-size').toBe(12)
      expect(typed.searchForRow, 'search-for row font-size').toBe(13)
      expect(typed.groupHeading, 'group heading font-size').toBe(11)
      expect(typed.rowTitle, 'suggestion row font-size').toBe(13)
      expect(typed.rowSubtitle, 'suggestion subtitle font-size').toBe(12)

      // Rows are about 36px tall, matches are bolded, and rows are capped (the
      // rest sit behind "See all results").
      expect(rowHeight, 'suggestion row height').toBeGreaterThanOrEqual(34)
      expect(rowHeight, 'suggestion row height').toBeLessThanOrEqual(44)
      expect(boldMatch, 'matched text should contain the query').toMatch(/well/i)
      expect(suggestionRows, 'visible suggestion rows').toBeLessThanOrEqual(6)

      // No inner scrollbar, and the panel fits inside the viewport.
      expect(overflow.overflowY, 'dropdown must not scroll internally').not.toBe('auto')
      expect(overflow.overflowY, 'dropdown must not scroll internally').not.toBe('scroll')
      expect(overflow.scrollHeight, 'dropdown must not overflow').toBeLessThanOrEqual(overflow.clientHeight + 1)
      expect(
        overflow.bottom,
        `dropdown bottom ${overflow.bottom} exceeds viewport ${overflow.viewport}`,
      ).toBeLessThanOrEqual(overflow.viewport + 1)
    })
  }
})

test.describe('about stats — measured', () => {
  for (const vp of VIEWPORTS) {
    test(`static final values, no count-up @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await stubApi(page)
      await page.goto('/about')
      await page.waitForSelector('[data-testid="about-stats"]', { timeout: 20_000 })

      const stats = page.getByTestId('about-stats')

      // The numbers are the final strings on first render — nothing starts at 0.
      for (const value of ['48', '120K+', '9,500+', '1,200+', '4.9★', '320']) {
        await expect(stats.getByText(value, { exact: true })).toBeVisible()
      }

      // No CountUp marker (`.rd-num`) anywhere on the About route.
      expect(await page.locator('.rd-num').count(), 'About page must not use the count-up animation').toBe(0)

      // Typography: number ~28–32px desktop, label 13px.
      const valueFs = await stats
        .getByTestId('about-stat-value')
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
      const labelFs = await stats
        .getByTestId('about-stat-label')
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))

      console.log(`[measure][${vp.name}] aboutValues="${(await stats.locator('p').allInnerTexts()).filter(Boolean).join(' | ')}" valueFontSize=${valueFs} labelFontSize=${labelFs} countUpNodes=0`)

      expect(valueFs, 'about stat number font-size').toBeGreaterThanOrEqual(28)
      expect(valueFs, 'about stat number font-size').toBeLessThanOrEqual(32)
      expect(labelFs, 'about stat label font-size').toBe(13)

      await stats.scrollIntoViewIfNeeded()
      await page.waitForTimeout(300)
      await stats.screenshot({ path: `e2e/screenshots/about-stats-${vp.name}.png` })
    })
  }
})

test.describe('landing home — experiences section', () => {
  for (const vp of VIEWPORTS) {
    test(`six cards link to the catalogue @ ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await stubApi(page)
      await page.goto('/')
      const section = page
        .locator('section', { has: page.getByRole('heading', { name: /Shared Moments Worth Remembering/i }) })
        .first()
      await section.scrollIntoViewIfNeeded()
      await page.waitForTimeout(600)
      await expect(section.locator('article')).toHaveCount(SAMPLE_LIMIT)
      console.log(`[measure][${vp.name}] homeExperienceCards=${await section.locator('article').count()}`)
      await section.screenshot({ path: `e2e/screenshots/home-experiences-${vp.name}.png` })
    })
  }
})
