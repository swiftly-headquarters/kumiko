import { use } from "react"
import { useParams } from "react-router"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { NotFound } from "@/components/docs/boundary"
import { ButtonLink } from "@/components/docs/button-link"
import { Link } from "@/components/docs/link"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import type { ComponentEntry } from "@/lib/docs/types"
import { cn } from "@/lib/utils"

import { CodeView } from "@/components/docs/code-view"
import { CopyPage } from "@/components/docs/copy-page"
import { Rise } from "@/components/docs/rise"
import { Toc } from "@/components/docs/toc"
import { getComponentPage } from "@/lib/api"
import { components, getComponent, groups } from "@/lib/docs/components"
import { exampleStart, sectionsFor } from "@/lib/docs/sections"
import { DemoBlock } from "./_parts/demo-block"
import { Install } from "./_parts/install"
import { PropsTable } from "./_parts/props-table"
import { Section } from "./_parts/section"

export default function Page() {
  const entry = getComponent(useParams().slug ?? "")
  return entry ? <ComponentPage key={entry.slug} entry={entry} /> : <NotFound />
}

function ComponentPage({ entry }: { entry: ComponentEntry }) {
  const slug = entry.slug
  const { doc, install } = use(getComponentPage(slug))
  const props = doc!.props
  const examples = doc!.examples
  const hasHero = examples.some((e) => e.demo === "default")
  const usage = examples.find((e) => e.demo === "default")?.code ?? ""

  const sections = sectionsFor(entry, examples)
  const exampleIds = sections.slice(exampleStart(entry)).map((s) => s.id)

  const ordered = groups.flatMap((g) =>
    components.filter((c) => c.group === g.id)
  )
  const i = ordered.indexOf(entry)
  const prev = ordered[i - 1]
  const next = ordered[i + 1]
  const group = groups.find((g) => g.id === entry.group)

  return (
    <div className="flex justify-center gap-10 md:pl-6">
      <article className="flex w-full max-w-4xl min-w-0 flex-col gap-14 py-8">
        <Rise className="flex flex-col gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/components" />}>
                  Components
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              {group && (
                <>
                  <BreadcrumbItem>
                    <BreadcrumbLink
                      render={<Link href={`/components#${group.id}`} />}
                    >
                      {group.title}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                </>
              )}
              <BreadcrumbItem>
                <BreadcrumbPage>{entry.title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1 className="text-4xl font-semibold tracking-tight">
            {entry.title}
          </h1>
          <p className="text-lg text-muted-foreground">{entry.description}</p>
          <div className="mt-2 flex items-center gap-2">
            <CopyPage markdown={doc!.markdown} />
            <div className="ml-auto flex gap-1">
              <PagerLink entry={prev} dir="prev" />
              <PagerLink entry={next} dir="next" />
            </div>
          </div>
        </Rise>

        {entry.visual && hasHero && (
          <Section id="preview" title="Preview">
            <DemoBlock
              slug={slug}
              {...examples.find((e) => e.demo === "default")!}
            />
          </Section>
        )}

        <Section id="installation" title="Installation">
          <Install slug={slug} item={install!} />
        </Section>

        <Section id="usage" title="Usage">
          <CodeView code={usage} />
        </Section>

        {entry.visual &&
          examples.map((e, i) => {
            return (
              <Section
                key={e.demo}
                id={exampleIds[i]}
                title={e.title}
                note={e.note}
              >
                <DemoBlock slug={slug} {...e} />
              </Section>
            )
          })}

        <Section id="api-reference" title="API Reference">
          <PropsTable rows={props} />
        </Section>
        <nav
          aria-label="Pagination"
          className="grid gap-3 border-t pt-6 text-sm sm:grid-cols-2"
        >
          {prev ? <PagerCard entry={prev} dir="prev" /> : <span />}
          {next && <PagerCard entry={next} dir="next" />}
        </nav>
      </article>
      <aside className="sticky top-17 hidden h-[calc(100svh-4.25rem)] w-56 shrink-0 overflow-y-auto py-8 xl:block">
        <Toc items={sections} />
      </aside>
    </div>
  )
}

function PagerCard({
  entry,
  dir,
}: {
  entry: ComponentEntry
  dir: "prev" | "next"
}) {
  const Icon = dir === "prev" ? ChevronLeftIcon : ChevronRightIcon
  const group = groups.find((g) => g.id === entry.group)
  return (
    <Link
      href={`/components/${entry.slug}`}
      className={cn(
        "group flex flex-col gap-1 rounded-xl border bg-card/60 p-4 backdrop-blur-md transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out outline-none hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-card hover:shadow-lg hover:shadow-black/5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        dir === "next" && "items-end text-right sm:col-start-2"
      )}
    >
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        {dir === "prev" && <Icon className="size-3.5" />}
        {dir === "prev" ? "Previous" : "Next"}
        {group && <span aria-hidden>·</span>}
        {group && group.title}
        {dir === "next" && <Icon className="size-3.5" />}
      </span>
      <span className="font-medium">{entry.title}</span>
      <span className="line-clamp-1 text-muted-foreground">
        {entry.description}
      </span>
    </Link>
  )
}

function PagerLink({
  entry,
  dir,
}: {
  entry?: ComponentEntry
  dir: "prev" | "next"
}) {
  const Icon = dir === "prev" ? ChevronLeftIcon : ChevronRightIcon
  const label = dir === "prev" ? "Previous" : "Next"
  if (!entry)
    return (
      <Button variant="outline" size="icon-sm" disabled aria-label={label}>
        <Icon />
      </Button>
    )
  return (
    <ButtonLink
      href={`/components/${entry.slug}`}
      aria-label={`${label}: ${entry.title}`}
      variant="outline"
      size="icon-sm"
    >
      <Icon />
    </ButtonLink>
  )
}
