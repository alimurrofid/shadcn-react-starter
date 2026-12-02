import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '@/lib/error-reporting'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback: (error: unknown, reset: () => void) => ReactNode
}

interface ErrorBoundaryState {
  error: unknown
}

/**
 * Minimal React error boundary used to isolate feature crashes from the
 * application shell.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    reportError(error, {
      source: 'error-boundary',
      componentStack: info.componentStack,
    })
  }

  reset = (): void => {
    this.setState({ error: null })
  }

  render(): ReactNode {
    if (this.state.error !== null) {
      return this.props.fallback(this.state.error, this.reset)
    }
    return this.props.children
  }
}
