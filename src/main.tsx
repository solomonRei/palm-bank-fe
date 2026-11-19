import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { AxiosError } from 'axios'
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { errorMessage } from '@/lib/api/client'
import { getMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { useSession } from '@/stores/session-store'
import { DirectionProvider } from './context/direction-provider'
import { FontProvider } from './context/font-provider'
import { ThemeProvider } from './context/theme-provider'
// Generated Routes
import { routeTree } from './routeTree.gen'
// Styles
import './styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx are answers, not outages: retry only network errors and 5xx.
      retry: (failureCount, error) =>
        failureCount < 2 &&
        !(error instanceof AxiosError && (error.response?.status ?? 500) < 500),
      refetchOnWindowFocus: true,
      staleTime: 5 * 1000,
    },
  },
  queryCache: new QueryCache({
    onError: (error, query) => {
      // Background refetches fail quietly; the first load of a page shows its own error state.
      if (query.state.data !== undefined) return
      if (error instanceof AxiosError && !error.response) {
        toast.error(getMessages(common).errors.unreachable, { id: 'network', description: errorMessage(error) })
      }
    },
  }),
})

// Another signed-in or impersonated user sees other accounts and orders: drop every cached answer
// and refetch what is on screen with the new X-User / X-Impersonate headers.
useSession.subscribe((s, prev) => {
  if (s.username !== prev.username || s.impersonating !== prev.impersonating) {
    void queryClient.resetQueries()
  }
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

// Render the app
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <FontProvider>
            <DirectionProvider>
              <RouterProvider router={router} />
            </DirectionProvider>
          </FontProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}
