import type { ComponentProps } from 'react'
import { Link } from '@tanstack/react-router'

type LinkProps = Omit<ComponentProps<typeof Link>, 'to'>

export interface DynamicLinkProps extends LinkProps {
  to: string
}

/**
 * Single adapter for navigation URLs that come from the backend menu tree.
 * TanStack Router cannot statically type runtime URLs, so the cast is
 * intentionally isolated here instead of being repeated across components.
 */
export function DynamicLink({ to, ...props }: DynamicLinkProps) {
  return <Link to={to as never} {...props} />
}
