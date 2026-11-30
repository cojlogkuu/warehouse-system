import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from '@/api/query-client'
import { QUERY_KEYS } from '@/common/constants'
import { ToastProvider } from '@/components/toast-provider'
import { AuthProvider } from '@/features/auth/auth-provider'
import '@/index.css'
import { router } from '@/routes/router'

// A refused request may mean that the role has changed, so the profile is read again
const queryClient: QueryClient = createQueryClient(() => {
  void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.session })
})

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root element #root was not found')
}

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
)
