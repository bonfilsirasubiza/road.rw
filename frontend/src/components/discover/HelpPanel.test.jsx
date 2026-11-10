import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const success = vi.fn()
const error = vi.fn()
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({ success, error, info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() }),
}))

vi.mock('../../api/client', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

import api from '../../api/client'
import HelpPanel from './HelpPanel'

function renderPanel(props) {
  return render(
    <MemoryRouter>
      <HelpPanel open onOpen={vi.fn()} onClose={vi.fn()} journey="ready" {...props} />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  document.querySelectorAll('[data-moment-viewer]').forEach((n) => n.remove())
})

beforeEach(() => {
  success.mockClear()
  error.mockClear()
  api.post.mockReset()
})

describe('HelpPanel', () => {
  it('opens a dialog and traps initial focus inside it', () => {
    renderPanel()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(document.activeElement.closest('[role="dialog"]')).not.toBeNull()
  })

  it('closes on Escape', () => {
    const onClose = vi.fn()
    renderPanel({ onClose })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('hides the launcher while the story viewer is open', () => {
    const marker = document.createElement('div')
    marker.setAttribute('data-moment-viewer', '')
    document.body.appendChild(marker)
    render(
      <MemoryRouter>
        <HelpPanel open={false} onOpen={vi.fn()} onClose={vi.fn()} journey="ready" />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument()
  })

  it('falls back to a support email when the report cannot be sent', async () => {
    api.post.mockRejectedValue(new Error('offline'))
    renderPanel()
    fireEvent.change(screen.getByPlaceholderText('Tell us what went wrong'), {
      target: { value: 'Nothing loads' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('support@roadnet.co'),
    )
  })

  it('confirms a successful report', async () => {
    api.post.mockResolvedValue({ data: {} })
    renderPanel()
    fireEvent.change(screen.getByPlaceholderText('Tell us what went wrong'), {
      target: { value: 'A bug' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))
    await waitFor(() => expect(success).toHaveBeenCalled())
  })
})
