import { Component, type ReactNode } from "react"

import { Link } from "@/components/docs/link"
import { isNotFound } from "@/lib/api"

export function NotFound() {
  return (
    <div className="flex min-h-[60svh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">404</h1>
      <p className="text-muted-foreground">This page could not be found.</p>
      <Link href="/" className="text-sm underline underline-offset-4">
        Back home
      </Link>
    </div>
  )
}

type Props = { children: ReactNode; resetKey?: unknown }

export class Boundary extends Component<Props, { error: unknown }> {
  state = { error: null as unknown }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey)
      this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    if (isNotFound(this.state.error)) return <NotFound />
    return (
      <p role="alert" className="p-6 text-center text-sm text-muted-foreground">
        This page is temporarily unavailable. Try again shortly.
      </p>
    )
  }
}
