import { ErrorScreen } from './error-screen'

export function UnauthorisedError() {
  return <ErrorScreen code={401} />
}
