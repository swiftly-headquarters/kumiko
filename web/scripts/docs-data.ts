import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { icons } from "lucide-react"

import { getCatalog, getPresets } from "../lib/builder/catalog.ts"
import { components, groups } from "../lib/docs/components.ts"
import { pageToMarkdown } from "../lib/docs/markdown.ts"
import {
  hasControls,
  listExamples,
  readDemoSource,
  readProps,
  readRegistryItem,
} from "../lib/docs/source.ts"

const registry: {
  items: { name: string; type: string; title: string; description: string }[]
} = JSON.parse(readFileSync("registry.json", "utf8"))

const blocks = registry.items
  .filter((i) => i.type === "registry:block")
  .map(({ name, title, description }) => ({ name, title, description }))

const docs = Object.fromEntries(
  components.map((c) => {
    const props = readProps(c.slug)
    const examples = listExamples(c.slug)
    return [
      c.slug,
      {
        examples: examples.map((e) => ({
          ...e,
          code: readDemoSource(c.slug, e.demo),
          controls: hasControls(c.slug, e.demo),
        })),
        props,
        markdown: pageToMarkdown(props, examples, c),
      },
    ]
  })
)

const data = {
  groups,
  components,
  blocks,
  catalog: getCatalog(),
  presets: Object.fromEntries(
    components.map((c) => [c.slug, getPresets(c.slug)])
  ),
  docs,
  registry: Object.fromEntries(
    registry.items.map((i) => [i.name, readRegistryItem(i.name)])
  ),
  icons: Object.keys(icons),
}

mkdirSync("../server/dist", { recursive: true })
writeFileSync("../server/dist/docs.json", JSON.stringify(data))
console.log(
  `docs.json: ${components.length} components, ${blocks.length} blocks`
)
