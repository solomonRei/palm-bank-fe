import { createContext, useContext, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { alerts } from '@/lib/api/client'
import type { Alert } from '@/lib/api/types'
import { getMessages } from '@/i18n'
import { common } from '@/i18n/common'

const AlertStreamContext = createContext(false)

/**
 * Subscribes to AlertService's server-sent events once for the whole console: each new alert
 * shows a toast and refreshes alert lists, the bell counter and the orders that caused it.
 */
export function AlertStreamProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const source = new EventSource(alerts.streamUrl)
    // AlertService sends nothing until the first alert, so 'open' may never fire while the
    // request is healthy and pending. Treat the stream as live until the browser reports an error.
    let lastError = 0
    const timer = window.setInterval(
      () =>
        setConnected(source.readyState !== EventSource.CLOSED && Date.now() - lastError > 5000),
      1500
    )
    source.onopen = () => setConnected(true)
    source.onerror = () => {
      lastError = Date.now()
      setConnected(false)
    }
    source.addEventListener('alert', (event) => {
      const alert = JSON.parse((event as MessageEvent).data) as Alert
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      const show =
        alert.severity === 'CRITICAL'
          ? toast.error
          : alert.severity === 'WARNING'
            ? toast.warning
            : toast.info
      show(alert.title, {
        description: alert.message,
        action: {
          label: getMessages(common).stream.open,
          onClick: () => navigate({ to: '/alerts', search: { id: alert.id } }),
        },
      })
    })
    return () => {
      window.clearInterval(timer)
      source.close()
    }
  }, [qc, navigate])

  return (
    <AlertStreamContext.Provider value={connected}>{children}</AlertStreamContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAlertStreamStatus = () => useContext(AlertStreamContext)
