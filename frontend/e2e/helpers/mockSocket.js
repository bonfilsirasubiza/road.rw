/**
 * Shared e2e helper: mock the portal chat/notification WebSocket.
 *
 * PortalShell mounts `useNotificationsSocket`, which opens a real
 * `ws://<host>/ws/chat` connection on every portal route. The backend is not
 * part of the frontend sandbox, so the browser itself logs
 * "WebSocket connection to … failed" as a console error — which cannot be
 * suppressed from application code because the browser emits it at the network
 * layer. Mocking the socket with Playwright keeps the route's console clean and
 * makes the assertion "0 console errors per route" meaningful (it tests the app,
 * not the missing backend).
 *
 * Call before navigating. Safe to call more than once.
 */
export async function mockPortalSocket(page) {
  await page.routeWebSocket(/\/ws\//, () => {
    /* Leave the mock open: messages are accepted and dropped. The client's
       `onopen` fires, no browser network error is logged. */
  })
}

export default mockPortalSocket
