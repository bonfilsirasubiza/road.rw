import { describe, it, expect } from 'vitest'
import {
  readSidebarCollapsed,
  writeSidebarCollapsed,
  PORTAL_SIDEBAR_KEY,
  PORTAL_SIDEBAR_VERSION,
} from './sidebarStorage'

function fakeStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  }
}

const record = (collapsed) =>
  JSON.stringify({ v: PORTAL_SIDEBAR_VERSION, collapsed })

describe('sidebar collapse persistence', () => {
  it('reads a versioned record written by this build', () => {
    const storage = fakeStorage()
    storage.setItem(PORTAL_SIDEBAR_KEY, record(true))
    expect(readSidebarCollapsed(storage)).toBe(true)
    storage.setItem(PORTAL_SIDEBAR_KEY, record(false))
    expect(readSidebarCollapsed(storage)).toBe(false)
  })

  it('defaults to expanded when nothing is stored', () => {
    expect(readSidebarCollapsed(fakeStorage())).toBe(false)
  })

  it('ignores and clears a malformed value under the current key', () => {
    const storage = fakeStorage()
    storage.setItem(PORTAL_SIDEBAR_KEY, 'collapsed')
    expect(readSidebarCollapsed(storage)).toBe(false)
    expect(storage.getItem(PORTAL_SIDEBAR_KEY)).toBe(null)
  })

  it('ignores and clears the old portal.sidebar.collapsed key', () => {
    const storage = fakeStorage()
    storage.setItem('portal.sidebar.collapsed', 'collapsed')
    expect(readSidebarCollapsed(storage)).toBe(false)
    expect(storage.getItem('portal.sidebar.collapsed')).toBe(null)
  })

  it('ignores and clears the legacy roadnet_sidebar value', () => {
    const storage = fakeStorage()
    storage.setItem('roadnet_sidebar', 'collapsed')
    expect(readSidebarCollapsed(storage)).toBe(false)
    expect(storage.getItem('roadnet_sidebar')).toBe(null)
  })

  it('writes a versioned record and clears the legacy keys', () => {
    const storage = fakeStorage()
    storage.setItem('portal.sidebar.collapsed', 'collapsed')
    storage.setItem('roadnet_sidebar', 'collapsed')
    writeSidebarCollapsed(true, storage)
    expect(JSON.parse(storage.getItem(PORTAL_SIDEBAR_KEY))).toEqual({
      v: PORTAL_SIDEBAR_VERSION,
      collapsed: true,
    })
    expect(storage.getItem('portal.sidebar.collapsed')).toBe(null)
    expect(storage.getItem('roadnet_sidebar')).toBe(null)
    writeSidebarCollapsed(false, storage)
    expect(readSidebarCollapsed(storage)).toBe(false)
  })
})
