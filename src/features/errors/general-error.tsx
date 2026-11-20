import { ErrorScreen } from './error-screen'

type GeneralErrorProps = React.HTMLAttributes<HTMLDivElement> & {
  minimal?: boolean
}

export function GeneralError({ className, minimal = false }: GeneralErrorProps) {
  return <ErrorScreen code={500} minimal={minimal} className={className} />
}
