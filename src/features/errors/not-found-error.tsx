import { ErrorScreen } from './error-screen'

export function NotFoundError() {
  return <ErrorScreen code={404} />
}
