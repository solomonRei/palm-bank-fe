import { useNavigate, useRouter } from '@tanstack/react-router'
import { useMessages } from '@/i18n'
import { errorPages } from '@/i18n/messages/errors'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export function ErrorScreen({
  code,
  minimal = false,
  actions = true,
  className,
}: {
  code: 401 | 403 | 404 | 500 | 503
  minimal?: boolean
  actions?: boolean
  className?: string
}) {
  const navigate = useNavigate()
  const { history } = useRouter()
  const t = useMessages(errorPages)
  return (
    <div className={cn('h-svh w-full', className)}>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        {!minimal && <h1 className='text-[7rem] leading-tight font-bold'>{code}</h1>}
        <span className='font-medium'>{t[code].title}</span>
        <p className='max-w-sm text-center text-muted-foreground'>{t[code].text}</p>
        {actions && !minimal && (
          <div className='mt-6 flex gap-4'>
            <Button variant='outline' onClick={() => history.go(-1)}>
              {t.back}
            </Button>
            <Button onClick={() => navigate({ to: '/' })}>{t.home}</Button>
          </div>
        )}
      </div>
    </div>
  )
}
