import { lazy, Suspense, type ComponentType } from "react"

import type { Controls } from "@/components/docs/controls-panel"

type Props = Record<string, unknown>
type DemoModule = { default: ComponentType<Props>; controls?: Controls }

const demos = import.meta.glob<DemoModule>("/docs/demos/*/*.tsx")

export const defaultDemos = new Set(
  Object.keys(demos)
    .filter((p) => p.endsWith("/default.tsx"))
    .map((p) => p.split("/")[3])
)

const modules = new Map<string, Promise<DemoModule>>()
export function loadDemo(slug: string, demo: string) {
  const key = `/docs/demos/${slug}/${demo}.tsx`
  let m = modules.get(key)
  if (!m) {
    const load = demos[key]
    m = load ? load() : Promise.reject(new Error(`no demo ${key}`))
    modules.set(key, m)
  }
  return m
}

export function preloadDemo(slug: string, demo: string) {
  void loadDemo(slug, demo).catch(() => {})
}

const cache = new Map<string, ComponentType<Props>>()
function load(slug: string, demo: string) {
  const key = `${slug}/${demo}`
  let C = cache.get(key)
  if (!C) {
    C = lazy(() => loadDemo(slug, demo))
    cache.set(key, C)
  }
  return C
}

export function DemoRender({
  slug,
  demo,
  props,
}: {
  slug: string
  demo: string
  props?: Props
}) {
  const Demo = load(slug, demo)
  return (
    <Suspense fallback={null}>
      <Demo {...props} />
    </Suspense>
  )
}
