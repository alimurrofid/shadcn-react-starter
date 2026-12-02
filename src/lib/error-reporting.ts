interface ErrorContext {
  source?: string
  [key: string]: unknown
}

/**
 * Central error reporting hook. Wire this to Sentry/OpenTelemetry in a real
 * deployment by replacing the implementation below.
 */
export function reportError(error: unknown, context: ErrorContext = {}): void {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.error('[app-error]', error, context)
  }
}
