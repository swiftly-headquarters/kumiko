export type Group =
  "overlays" | "menus" | "controls" | "disclosure" | "display" | "chat"

export type ComponentEntry = {
  slug: string
  title: string
  group: Group
  visual: boolean
  description: string
}

export type Example = { title: string; demo: string; note?: string }

export type PropRow = {
  prop: string
  type: string
  default: string
  description: string
}
