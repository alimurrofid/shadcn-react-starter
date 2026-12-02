import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { registerApiClientHandlers } from '@/api/client'
import { isApiError } from '@/api/errors'
import { i18n } from '@/plugins/i18n/setup'
import {
  registerSessionClearedHandler,
  useAuthStore,
} from '@/stores/auth-store'
import { hydrateThemeDocument } from '@/stores/theme-store'
import { reportError } from '@/lib/error-reporting'
import { sanitizeRedirect } from '@/lib/redirect'
import { envError } from '@/utils/env'
import { LOGIN_PATH } from '@/constants/app'
import { USE_MOCK } from '@/constants/app-config'
// Generated Routes
import { routeTree } from './routeTree.gen'
// Styles
import './styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (
          isApiError(error) &&
          error.status >= 400 &&
          error.status < 500 &&
          error.status !== 408 &&
          error.status !== 429
        ) {
          return false
        }

        if (import.meta.env.DEV) return false
        return failureCount < 3
      },
      refetchOnWindowFocus: import.meta.env.PROD,
      staleTime: 5 * 60 * 1000,
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      if (!isApiError(error)) return

      if (error.status === 401) {
        const state = useAuthStore.getState()
        const wasAuthenticated = state.isAuthenticated
        state.reset()
        if (wasAuthenticated) {
          toast.error(i18n.t('auth:signIn.sessionExpired'))
        }
        if (!router.state.location.pathname.startsWith(LOGIN_PATH)) {
          const redirect = sanitizeRedirect(router.history.location.href)
          void router.navigate({
            to: LOGIN_PATH,
            search: { redirect },
            replace: true,
          })
        }
      }

      if (error.status === 500) {
        toast.error(i18n.t('errors:api.internalError'))
        if (import.meta.env.PROD) {
          void router.navigate({ to: '/500' })
        }
      }
    },
  }),
})

// Create a new router instance
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
})

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

registerSessionClearedHandler(() => {
  queryClient.clear()
})

registerApiClientHandlers({
  getLocale: () => i18n.language,
  onAuthContext: (context) => {
    useAuthStore.getState().setAuthContext(context)
  },
  onSessionExpired: () => {
    const state = useAuthStore.getState()
    const wasAuthenticated = state.isAuthenticated
    state.reset()
    if (wasAuthenticated) {
      toast.error(i18n.t('auth:signIn.sessionExpired'))
    }
    if (!router.state.location.pathname.startsWith(LOGIN_PATH)) {
      const redirect = sanitizeRedirect(router.history.location.href)
      void router.navigate({
        to: LOGIN_PATH,
        search: { redirect },
        replace: true,
      })
    }
  },
})

async function bootstrapApp() {
  hydrateThemeDocument()

  window.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason, { source: 'unhandledrejection' })
  })
  window.addEventListener('error', (event) => {
    reportError(event.error ?? event.message, { source: 'window-error' })
  })

  if (import.meta.env.DEV && USE_MOCK) {
    const { worker } = await import('@/mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }

  if (envError) {
    toast.error(i18n.t('common:toast.invalidEnv'))
  }

  // Render the app
  const rootElement = document.getElementById('root')!
  if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement)
    root.render(
      <StrictMode>
        <I18nextProvider i18n={i18n}>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
          </QueryClientProvider>
        </I18nextProvider>
      </StrictMode>
    )
  }
}

void bootstrapApp()
