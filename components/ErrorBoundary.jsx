import { Component } from 'react'
import ErrorPage from './ErrorPage'

// Without this, an error while drawing a page leaves a blank screen.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(err) {
    console.error('Page error:', err)
  }

  // Moving to another page starts afresh.
  componentDidUpdate(prev) {
    if (this.state.failed && prev.path !== this.props.path) this.setState({ failed: false })
  }

  render() {
    return this.state.failed ? <ErrorPage code={500} locale={this.props.locale} bare /> : this.props.children
  }
}
