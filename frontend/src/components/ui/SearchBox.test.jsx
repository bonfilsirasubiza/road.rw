import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import SearchBox from './SearchBox'
import { search as searchService } from '../../services/searchService'

vi.mock('../../services/searchService', () => ({
  trending: () => ['Travel', 'Music'],
  groupResults: (items) => {
    const order = []
    const map = new Map()
    const labels = { place: 'Places', community: 'Communities', user: 'People' }
    const icons = { place: 'map-pin', community: 'users', user: 'user' }
    for (const item of items) {
      if (!map.has(item.type)) {
        map.set(item.type, { key: item.type, label: labels[item.type] || 'Results', icon: icons[item.type] || 'sparkles', items: [] })
        order.push(item.type)
      }
      map.get(item.type).items.push(item)
    }
    return order.map((key) => map.get(key))
  },
  search: vi.fn(),
}))

const mockResults = [
  { id: 'u1', title: 'Sunset Beach', subtitle: 'Place', type: 'place', icon: 'map-pin' },
  { id: 'u2', title: 'Sunny Cafe', subtitle: 'Place', type: 'place', icon: 'map-pin' },
  { id: 'u3', title: 'Sunset Runners', subtitle: 'Community', type: 'community', icon: 'users' },
]

beforeEach(() => {
  localStorage.clear()
  vi.mocked(searchService).mockReset()
  vi.mocked(searchService).mockImplementation(async (q) =>
    mockResults.filter((r) => r.title.toLowerCase().includes(String(q).toLowerCase())),
  )
})

const input = () => screen.getByRole('combobox')

describe('SearchBox', () => {
  it('groups matches and bolds the matched substring', async () => {
    render(<SearchBox />)
    fireEvent.focus(input())
    fireEvent.change(input(), { target: { value: 'sun' } })

    const rows = await screen.findAllByTestId('search-row-title')
    expect(rows).toHaveLength(3)
    expect(screen.getAllByTestId('search-group-heading')).toHaveLength(2)
    expect(document.querySelector('mark')?.textContent?.toLowerCase()).toBe('sun')
  })

  it('navigates results with the keyboard and commits on Enter', async () => {
    const onSubmit = vi.fn()
    render(<SearchBox onSubmit={onSubmit} />)
    const box = input()
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: 'sun' } })
    await screen.findAllByTestId('search-row-title')

    fireEvent.keyDown(box, { key: 'ArrowDown' })
    expect(box.getAttribute('aria-activedescendant')).toBeTruthy()
    fireEvent.keyDown(box, { key: 'Enter' })

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('Sunset Beach'))
  })

  it('stores, lists and removes recent searches', async () => {
    const onSubmit = vi.fn()
    render(<SearchBox onSubmit={onSubmit} />)
    const box = input()
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: 'hello' } })
    fireEvent.keyDown(box, { key: 'Enter' })

    expect(onSubmit).toHaveBeenCalledWith('hello')
    expect(JSON.parse(localStorage.getItem('roadnet:recent-searches'))).toContain('hello')

    fireEvent.click(screen.getByTestId('search-clear'))
    fireEvent.focus(box)

    const row = await screen.findByTestId('search-recent-row')
    expect(row).toHaveTextContent('hello')

    fireEvent.click(screen.getByTestId('search-recent-remove'))
    expect(screen.queryByTestId('search-recent-row')).toBeNull()
    expect(JSON.parse(localStorage.getItem('roadnet:recent-searches'))).toEqual([])
  })

  it('debounces autocomplete by 150ms', async () => {
    vi.useFakeTimers()
    try {
      render(<SearchBox />)
      fireEvent.focus(input())
      fireEvent.change(input(), { target: { value: 'sun' } })
      expect(searchService).not.toHaveBeenCalled()

      await act(async () => {
        vi.advanceTimersByTime(149)
      })
      expect(searchService).not.toHaveBeenCalled()

      await act(async () => {
        vi.advanceTimersByTime(1)
        await Promise.resolve()
      })
      expect(searchService).toHaveBeenCalledWith('sun', expect.anything())
    } finally {
      vi.useRealTimers()
    }
  })

  it('clears the query and results with the clear button', async () => {
    render(<SearchBox />)
    const box = input()
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: 'sun' } })
    await screen.findAllByTestId('search-row-title')

    fireEvent.click(screen.getByTestId('search-clear'))
    expect(box).toHaveValue('')
    expect(screen.queryByTestId('search-row-title')).toBeNull()
    expect(screen.queryByTestId('search-clear')).toBeNull()
  })
})
