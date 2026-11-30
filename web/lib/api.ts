import type { Catalog, Preset } from "@/lib/builder/catalog"
import { Client, GrpcError } from "@/lib/sdk"

const app = new Client().app

const cache = new Map<string, Promise<unknown>>()
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let p = cache.get(key) as Promise<T> | undefined
  if (!p) {
    p = load()
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return p
}

export const isNotFound = (e: unknown) => e instanceof GrpcError && e.code === 5

export const getCatalog = () =>
  once("catalog", async () => (await app.getCatalog({})).body as Catalog)

export const getComponentPage = (slug: string) =>
  once(
    `component/${slug}`,
    async () => (await app.getComponent({ slug })).body!
  )

export const getRegistryItem = (name: string) =>
  once(
    `registry/${name}`,
    async () => (await app.getRegistryItem({ name })).body!
  )

const decoder = new TextDecoder()
export const getPresets = (slug: string) =>
  once(`presets/${slug}`, async () =>
    ((await app.getPresets({ slug })).body?.presets ?? []).map((p): Preset => ({
      title: p.title,
      nodes: JSON.parse(decoder.decode(p.nodes)),
    }))
  )
