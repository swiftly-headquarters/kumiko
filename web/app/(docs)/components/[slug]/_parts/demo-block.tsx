import { use } from "react"

import { CodeView } from "@/components/docs/code-view"
import { loadDemo } from "@/components/docs/demo-render"
import { Preview } from "@/components/docs/preview"

export function DemoBlock({
  slug,
  demo,
  code,
  controls: hasControls,
}: {
  slug: string
  demo: string
  code: string
  controls: boolean
}) {
  const controls = hasControls ? use(loadDemo(slug, demo)).controls : undefined
  return (
    <Preview
      slug={slug}
      demo={demo}
      controls={controls}
      source={<CodeView code={code} />}
    />
  )
}
