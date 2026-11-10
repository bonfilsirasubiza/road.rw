import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import ResultsHeader from './ResultsHeader'

describe('ResultsHeader', () => {
  it('states the total count when everything is shown', () => {
    render(<ResultsHeader shown={12} total={12} />)
    expect(screen.getByRole('heading', { name: 'People you may click with' })).toBeInTheDocument()
    expect(screen.getByText('12 people match your criteria')).toBeInTheDocument()
  })

  it('uses the singular form for a single match', () => {
    render(<ResultsHeader shown={1} total={1} />)
    expect(screen.getByText('1 person matches your criteria')).toBeInTheDocument()
  })

  it('reports the visible subset when a quick filter narrows the list', () => {
    render(<ResultsHeader shown={3} total={12} />)
    expect(screen.getByText('Showing 3 of 12')).toBeInTheDocument()
  })

  it('reports the selected sort and hands the new key back', () => {
    const onSortChange = vi.fn()
    render(<ResultsHeader shown={3} total={3} sort="best" onSortChange={onSortChange} />)
    const select = screen.getByLabelText('Sort by')
    expect(select).toHaveValue('best')
    fireEvent.change(select, { target: { value: 'name' } })
    expect(onSortChange).toHaveBeenCalledWith('name')
  })

  it('renders a View All action only when the page provides one', () => {
    const onViewAll = vi.fn()
    const { rerender } = render(<ResultsHeader shown={3} total={3} />)
    expect(screen.queryByRole('button', { name: /View All/ })).not.toBeInTheDocument()
    rerender(<ResultsHeader shown={3} total={3} onViewAll={onViewAll} />)
    fireEvent.click(screen.getByRole('button', { name: /View All/ }))
    expect(onViewAll).toHaveBeenCalledTimes(1)
  })
})
