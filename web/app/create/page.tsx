import themeCss from "tailwindcss/theme.css?raw"

import { defaultDemos } from "@/components/docs/demo-render"
import { type Palette, ThemeBuilder } from "@/components/docs/theme-builder"
import { components, groups } from "@/lib/docs/components"
import { fonts } from "./fonts"

function readPalette(): Palette {
  const out: Palette = {}
  for (const [, name, step, value] of themeCss.matchAll(
    /--color-([a-z]+)-(\d+):\s*(oklch\([^)]*\))/g
  ))
    (out[name] ??= {})[step] = value
      .replace(/([\d.]+)%/, (_, n) => String(+(Number(n) / 100).toFixed(4)))
      .replace(/none/g, "0")
  return out
}

const palette = readPalette()

const tiles = components
  .filter((c) => defaultDemos.has(c.slug))
  .map(({ slug, title, group }) => ({ slug, title, group }))

export default function CreatePage() {
  return (
    <ThemeBuilder
      palette={palette}
      fonts={fonts}
      tiles={tiles}
      sections={groups}
    />
  )
}
