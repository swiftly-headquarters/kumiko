import { lazy, Suspense, useEffect } from "react"
import { Outlet, Route, Routes, useLocation } from "react-router"

import { Boundary, NotFound } from "@/components/docs/boundary"
import { getComponent } from "@/lib/docs/components"

const Home = lazy(() => import("@/app/(home)/page"))
const Blocks = lazy(() => import("@/app/(blocks)/blocks/page"))
const DocsLayout = lazy(() => import("@/app/(docs)/layout"))
const Components = lazy(() => import("@/app/(docs)/components/page"))
const ComponentPage = lazy(() => import("@/app/(docs)/components/[slug]/page"))
const Accessibility = lazy(() => import("@/app/(docs)/accessibility/page"))
const Contributing = lazy(() => import("@/app/(docs)/contributing/page"))
const Skill = lazy(() => import("@/app/(docs)/skill/page"))
const Builder = lazy(() => import("@/app/builder/page"))
const BuilderView = lazy(() => import("@/app/builder/view/page"))
const Create = lazy(() => import("@/app/create/page"))
const BlockView = lazy(() => import("@/app/view/[name]/page"))

const titles: Record<string, string> = {
  "/components": "Components",
  "/blocks": "Blocks",
  "/accessibility": "Accessibility",
  "/contributing": "Contributing",
  "/skill": "Design skill",
  "/builder": "Page builder",
  "/builder/view": "Page preview",
  "/create": "Create a theme",
}

function titleOf(pathname: string) {
  const p = pathname.replace(/(.)\/$/, "$1")
  const t =
    titles[p] ?? getComponent(p.replace(/^\/components\//, ""))?.title ?? ""
  return t ? `${t} - Kumiko` : "Kumiko"
}

function useScroll() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    document.title = titleOf(pathname)
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const id = decodeURIComponent(hash.slice(1))
    const scroll = () => {
      const el = document.getElementById(id)
      el?.scrollIntoView()
      return Boolean(el)
    }
    if (scroll()) return
    const observer = new MutationObserver(
      () => scroll() && observer.disconnect()
    )
    observer.observe(document.body, { childList: true, subtree: true })
    const timer = setTimeout(() => observer.disconnect(), 10_000)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [pathname, hash])
}

function Root() {
  useScroll()
  const { pathname } = useLocation()
  return (
    <Boundary resetKey={pathname}>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </Boundary>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Root />}>
        <Route index element={<Home />} />
        <Route path="blocks" element={<Blocks />} />
        <Route element={<DocsLayout />}>
          <Route path="components" element={<Components />} />
          <Route path="components/:slug" element={<ComponentPage />} />
          <Route path="accessibility" element={<Accessibility />} />
          <Route path="contributing" element={<Contributing />} />
          <Route path="skill" element={<Skill />} />
        </Route>
        <Route path="builder" element={<Builder />} />
        <Route path="builder/view" element={<BuilderView />} />
        <Route path="create" element={<Create />} />
        <Route path="view/:name" element={<BlockView />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
