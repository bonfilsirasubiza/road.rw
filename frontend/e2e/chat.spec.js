import { test, expect } from '@playwright/test'

/**
 * Measured acceptance for Messages (Section 6).
 *
 * Read from the real browser: the message region and conversation list have no
 * visible scrollbar while still scrolling, the conversation list paginates with
 * "Show more", the message region offers "Show earlier messages", and the
 * "Add friends" directory replaces the middle column with Suggested / Requests /
 * Invite tabs and a back arrow.
 */

const MEMBER = {
  id: 'e2e-member',
  username: 'e2e',
  displayName: 'E2E Member',
  email: 'e2e@example.com',
  role: 'USER',
  accountType: 'MEMBER',
  profileCompleted: true,
}

const PHOTO = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&h=200&q=75'
const NOW = new Date('2026-01-02T10:00:00Z').toISOString()

const NAMES = ['Amina', 'Bilal', 'Chidi', 'Dalia', 'Esi', 'Farid', 'Grace', 'Hakim', 'Iman', 'Jamal']

const CONNECTIONS = NAMES.map((name, i) => ({
  connectionId: `c${i + 1}`,
  otherUser: { id: `u${i + 1}`, displayName: name, username: name.toLowerCase(), profileImage: PHOTO },
}))

const SUMMARIES = CONNECTIONS.map((c, i) => ({
  connectionId: c.connectionId,
  unread: i < 3 ? i + 1 : 0,
  online: i % 3 === 0,
  lastMessage: { id: `m-${i}`, senderId: c.otherUser.id, content: `Message from ${c.otherUser.displayName}`, createdAt: NOW },
}))

const MESSAGES = [
  { id: 'm2', senderId: 'u1', content: 'Hi Amina', createdAt: NOW },
  { id: 'm1', senderId: 'u1', content: 'Hello there', createdAt: NOW },
]

const DIRECTORY = {
  hasMore: true,
  people: NAMES.slice(0, 6).map((name, i) => ({
    id: `p${i + 1}`,
    displayName: `${name} Person`,
    username: `person${i + 1}`,
    city: 'Kigali',
    profileImage: PHOTO,
    status: 'NONE',
    online: i % 2 === 0,
  })),
}

async function authAs(page) {
  await page.addInitScript((user) => {
    localStorage.setItem('roadnet_token', 'e2e-token')
    localStorage.setItem('roadnet_user', JSON.stringify(user))
    localStorage.setItem('portal.sidebar.collapsed', 'expanded')
    localStorage.setItem('portal.tour.seen', '1')
  }, MEMBER)

  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/api/me') return route.fulfill({ json: MEMBER })
      if (path === '/api/connection') return route.fulfill({ json: { connections: CONNECTIONS } })
      if (path === '/api/chat/summary') return route.fulfill({ json: { summaries: SUMMARIES } })
      if (path === '/api/chat/entitlements') return route.fulfill({ json: { features: { VOICE_CALL: true, VIDEO_CALL: true, PROTECTED_MESSAGE: true } } })
      if (path === '/api/introductions/sent') return route.fulfill({ json: [] })
      if (path === '/api/friends/directory') return route.fulfill({ json: DIRECTORY })
      if (/^\/api\/chat\/[^/]+\/messages$/.test(path)) return route.fulfill({ json: { messages: MESSAGES, hasMore: true } })
      return route.fulfill({ json: {} })
    },
  )
}

// A column with no visible scrollbar has no gutter between its layout width and
// its client width; content can still overflow (scrollHeight > clientHeight).
async function scrollbarMetrics(locator) {
  return locator.evaluate((el) => ({
    gutter: Math.abs(el.offsetWidth - el.clientWidth),
    overflows: el.scrollHeight > el.clientHeight + 4,
  }))
}

test.describe('messages — measured', () => {
  test('conversation list has no scrollbar and paginates; add-friends replaces the middle @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/connection')

    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()))

    // Conversation list: scrollable but no visible scrollbar.
    const listScroll = page.getByTestId('conversation-scroll')
    await expect(listScroll).toBeVisible()
    const listMetrics = await scrollbarMetrics(listScroll)
    expect(listMetrics.gutter).toBeLessThanOrEqual(1)
    expect(listMetrics.overflows).toBe(true)

    // 10 connections, one page of 8 → "Show more" is offered and then removed.
    const showMore = page.getByTestId('conversation-show-more')
    await expect(showMore).toBeVisible()
    await showMore.click()
    await expect(page.getByTestId('conversation-show-more')).toHaveCount(0)

    // With no thread selected the middle column defaults to Add friends.
    const panel = page.getByTestId('add-friends-panel')
    await expect(panel).toBeVisible()
    await expect(page.getByTestId('add-friends-tab-suggested')).toBeVisible()
    await expect(page.getByTestId('add-friends-tab-requests')).toBeVisible()
    await expect(page.getByTestId('add-friends-tab-invite')).toBeVisible()

    // Suggested shows people + Show more; no visible scrollbar in the body.
    expect(await page.getByRole('button', { name: /^Add$/ }).count()).toBeGreaterThan(0)
    const body = await scrollbarMetrics(page.getByTestId('add-friends-body'))
    expect(body.gutter).toBeLessThanOrEqual(1)

    // Requests tab empty state.
    await page.getByTestId('add-friends-tab-requests').click()
    await expect(page.getByText('No pending requests')).toBeVisible()

    // Invite tab: link, copy, phone and email.
    await page.getByTestId('add-friends-tab-invite').click()
    const inviteLink = page.getByTestId('add-friends-invite-link')
    await expect(inviteLink).toBeVisible()
    expect(await inviteLink.inputValue()).toContain('/register')
    await expect(page.getByTestId('add-friends-invite-copy')).toBeVisible()
    await expect(page.getByRole('link', { name: /Invite by phone/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Invite by email/ })).toBeVisible()

    await page.screenshot({ path: 'e2e/screenshots/messages-addfriends-1440x900.png', fullPage: true })

    // Back with no thread open returns to Discover.
    await page.getByTestId('add-friends-back').click()
    await expect(page).toHaveURL(/\/discover/)
  })

  test('message region has no scrollbar and offers Show earlier messages @1440x900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await authAs(page)
    await page.goto('/connection')

    await page.getByRole('button', { name: /Amina/ }).first().click()

    const list = page.getByTestId('message-list')
    await expect(list).toBeVisible()
    const metrics = await scrollbarMetrics(list)
    expect(metrics.gutter).toBeLessThanOrEqual(1)

    await expect(page.getByTestId('show-earlier')).toBeVisible()
    await page.getByTestId('show-earlier').click()
    await expect(list).toBeVisible()

    // Composer carries emoji + attachment + send controls.
    const emojiBtn = page.getByRole('button', { name: 'Insert emoji' })
    await expect(emojiBtn).toBeVisible()
    await emojiBtn.click()
    await expect(page.getByRole('menu').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible()
    await expect(page.getByLabel('Type a message')).toBeVisible()

    await page.screenshot({ path: 'e2e/screenshots/messages-thread-1440x900.png', fullPage: true })
  })

  test('Add friends replaces and restores the middle column @1280x720', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await authAs(page)
    await page.goto('/connection')

    await page.getByRole('button', { name: /Amina/ }).first().click()
    await expect(page.getByTestId('message-list')).toBeVisible()

    await page.getByRole('button', { name: /Add friends/ }).first().click()
    await expect(page.getByTestId('add-friends-panel')).toBeVisible()
    await expect(page.getByTestId('message-list')).toHaveCount(0)

    await page.getByTestId('add-friends-back').click()
    await expect(page.getByTestId('message-list')).toBeVisible()
    await expect(page.getByTestId('add-friends-panel')).toHaveCount(0)
  })
})
