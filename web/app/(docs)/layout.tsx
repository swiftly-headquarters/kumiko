import { Suspense } from "react"
import { Outlet } from "react-router"

import { Ambient } from "@/components/docs/ambient"
import { Navbar } from "@/components/docs/navbar"
import { DocsNavProvider, Sidebar } from "@/components/docs/sidebar"

export default function DocsLayout() {
  return (
    <DocsNavProvider>
      <Ambient />
      <Navbar menu />
      <div className="mx-auto grid max-w-[90rem] grid-cols-1 px-4 md:grid-cols-[15rem_minmax(0,1fr)] md:px-6">
        <Sidebar />
        <main className="min-w-0 pb-24">
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </DocsNavProvider>
  )
}
