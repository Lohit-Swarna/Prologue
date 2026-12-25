import { Component, type ReactNode } from 'react'

/** Part of the site may not arrive, when offline or just after an update. This says so, instead of a blank page. */
export class LoadGuard extends Component<{ message: string; retry: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto max-w-2xl p-4">
        <p className="text-lg">{this.props.message}</p>
        <button type="button" className="button-main mt-4" onClick={() => location.reload()}>{this.props.retry}</button>
      </div>
    )
  }
}
