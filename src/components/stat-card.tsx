import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  loading,
  className,
}: {
  title: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ElementType
  loading?: boolean
  className?: string
}) {
  return (
    <Card className={cn('gap-2', className)}>
      <CardHeader className='flex flex-row items-center justify-between space-y-0'>
        <CardTitle className='text-sm font-medium text-muted-foreground'>{title}</CardTitle>
        {Icon && <Icon className='size-4 text-muted-foreground' />}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className='h-8 w-24' />
        ) : (
          <div className='text-2xl font-bold tabular-nums'>{value}</div>
        )}
        {hint && <p className='mt-1 text-xs text-muted-foreground'>{hint}</p>}
      </CardContent>
    </Card>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon?: React.ElementType
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className='flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-10 text-center'>
      {Icon && <Icon className='size-8 text-muted-foreground/60' />}
      <p className='font-medium'>{title}</p>
      {children && <div className='text-sm text-muted-foreground'>{children}</div>}
    </div>
  )
}
