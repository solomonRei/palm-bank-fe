import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Wraps a control the effective user may not use: the caller disables it, this adds a tooltip
 * explaining why (a disabled button gets no pointer events, so the tooltip sits on a wrapper).
 */
export function RoleGate({
  allowed,
  reason,
  children,
}: {
  allowed: boolean
  reason: string
  children: React.ReactNode
}) {
  if (allowed) return <>{children}</>
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className='inline-flex cursor-not-allowed'>
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className='max-w-xs'>{reason}</TooltipContent>
    </Tooltip>
  )
}
