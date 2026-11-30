import "@fontsource-variable/inter"
import "@fontsource-variable/geist"
import "@fontsource-variable/dm-sans"
import "@fontsource-variable/figtree"
import "@fontsource-variable/manrope"
import "@fontsource-variable/plus-jakarta-sans"
import "@fontsource-variable/space-grotesk"
import "@fontsource-variable/ibm-plex-sans"
import "@fontsource-variable/lora"

const stack = (name: string, fallback = "sans-serif") =>
  `"${name} Variable", ${fallback}`

export const fonts = [
  { name: "Outfit", family: stack("Outfit") },
  { name: "Inter", family: stack("Inter") },
  { name: "Geist", family: stack("Geist") },
  { name: "DM Sans", family: stack("DM Sans") },
  { name: "Figtree", family: stack("Figtree") },
  { name: "Manrope", family: stack("Manrope") },
  { name: "Plus Jakarta Sans", family: stack("Plus Jakarta Sans") },
  { name: "Space Grotesk", family: stack("Space Grotesk") },
  { name: "IBM Plex Sans", family: stack("IBM Plex Sans") },
  { name: "Lora", family: stack("Lora", "serif") },
]
