import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(e) { return { error: e } }
  componentDidCatch(e) { console.error('[Boundary]', e) }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="rounded-2xl bg-white p-6 text-center shadow-xl ring-1 ring-slate-200">
            <p className="text-sm font-bold text-slate-900">Something broke on this screen</p>
            <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-100 p-3 text-left text-xs text-slate-700">
              {String(this.state.error?.message || this.state.error)}
            </pre>
            <button onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-accent-gradient px-4 py-2 text-sm font-bold text-white">
              Reload</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
