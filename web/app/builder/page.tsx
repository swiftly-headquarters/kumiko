import { use } from "react"

import { Builder } from "@/components/builder/builder"
import { getCatalog } from "@/lib/api"

export default function BuilderPage() {
  return <Builder catalog={use(getCatalog())} />
}
