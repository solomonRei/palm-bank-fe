import { ErrorScreen } from './error-screen'

export function MaintenanceError() {
  return <ErrorScreen code={503} actions={false} />
}
