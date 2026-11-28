import { ErrorPage } from './error-page'

export function SessionExpiredError() {
  return <ErrorPage code='419' />
}
