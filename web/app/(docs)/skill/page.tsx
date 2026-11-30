import { CheckIcon, PlusIcon, XIcon } from "lucide-react"

import { CodeView } from "@/components/docs/code-view"
import { Rise } from "@/components/docs/rise"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

type Rule = {
  title: string
  body: string
  good: React.ReactNode
  bad: React.ReactNode
}

const mono = "rounded-md bg-accent px-1.5 py-0.5 font-mono text-[0.9em]"

const hairline =
  "ring-1 ring-foreground/10 inset-shadow-[0_1px_0_0_rgb(255_255_255/0.55)] dark:inset-shadow-[0_1px_0_0_rgb(255_255_255/0.07)]"

function Backdrop({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex w-full items-center overflow-hidden py-3">
      <div
        aria-hidden
        className="absolute top-1/2 left-8 size-20 -translate-y-1/2 rounded-full bg-brand/70 blur-md"
      />
      <div className="relative w-full">{children}</div>
    </div>
  )
}

function Scrim({ scrim }: { scrim: string }) {
  return (
    <div className="relative flex w-full flex-col gap-2 overflow-hidden rounded-lg border bg-background p-4">
      <div className="h-3 w-24 rounded-md bg-foreground/40" />
      <div className="h-2.5 w-full rounded-md bg-foreground/20" />
      <div className="h-2.5 w-2/3 rounded-md bg-foreground/20" />
      <div aria-hidden className={cn("absolute inset-0", scrim)} />
    </div>
  )
}

const sections: { id: string; label: string; rules: Rule[] }[] = [
  {
    id: "typography",
    label: "Typography",
    rules: [
      {
        title: "Set content text at 14px",
        body: "Body text, buttons, data and every interactive element use text-sm. Larger sizes are for headings only.",
        good: (
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold">API tokens</p>
            <p className="text-sm">Production token expires in 30 days.</p>
          </div>
        ),
        bad: (
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold">API tokens</p>
            <p className="text-lg">Production token expires in 30 days.</p>
          </div>
        ),
      },
      {
        title: "Write headings in sentence case",
        body: "Capitalize the first word and proper nouns only. No title case, no uppercase headings.",
        good: <p className="text-lg font-semibold">Recent requests</p>,
        bad: <p className="text-lg font-semibold">Recent Requests</p>,
      },
      {
        title: "Avoid font-bold",
        body: "Component titles, labels and emphasis inside a sentence use font-medium. Keep font-semibold for page headings.",
        good: (
          <p className="text-sm">
            Review the <span className="font-medium">required</span> step.
          </p>
        ),
        bad: (
          <p className="text-sm">
            Review the <span className="font-bold">required</span> step.
          </p>
        ),
      },
      {
        title: "Shrink inline monospaced text",
        body: "Code inside a sentence is 0.9em, so it does not look larger than the text around it.",
        good: (
          <p className="text-sm">
            Edit <code className={mono}>notify.config.json</code> to continue.
          </p>
        ),
        bad: (
          <p className="text-sm">
            Edit{" "}
            <code className="rounded-md bg-accent px-1.5 py-0.5 font-mono text-base">
              notify.config.json
            </code>{" "}
            to continue.
          </p>
        ),
      },
      {
        title: "Inherit the theme font",
        body: "Text uses font-sans (Outfit by default) and code uses font-mono (Geist Mono). Do not hard-code a font family.",
        good: (
          <p className="text-sm">
            Run <code className={mono}>kura dev</code> to start.
          </p>
        ),
        bad: (
          <p className="text-sm" style={{ fontFamily: "Georgia, serif" }}>
            Run{" "}
            <code
              className="rounded-md bg-accent px-1.5 py-0.5 text-[0.9em]"
              style={{ fontFamily: "Georgia, serif" }}
            >
              kura dev
            </code>{" "}
            to start.
          </p>
        ),
      },
      {
        title: "Align changing numbers",
        body: "Counters, progress values and data readouts use tabular-nums, so the digits keep their width and columns line up as values change.",
        good: (
          <ul className="flex w-24 flex-col items-end text-sm tabular-nums">
            <li>1,111</li>
            <li>8,088</li>
            <li>1,181</li>
          </ul>
        ),
        bad: (
          <ul className="flex w-24 flex-col items-end text-sm">
            <li>1,111</li>
            <li>8,088</li>
            <li>1,181</li>
          </ul>
        ),
      },
    ],
  },
  {
    id: "color",
    label: "Color & surfaces",
    rules: [
      {
        title: "Use theme tokens, not raw colors",
        body: "bg-background, text-foreground, text-muted-foreground, bg-accent and border follow the theme and dark mode. Raw palette colors do not.",
        good: (
          <p className="rounded-md border bg-accent px-3 py-2 text-sm text-foreground">
            Saved
          </p>
        ),
        bad: (
          <p className="rounded-md border border-neutral-300 bg-neutral-200 px-3 py-2 text-sm text-black">
            Saved
          </p>
        ),
      },
      {
        title: "Mute secondary text",
        body: "Descriptions, hints and metadata use text-muted-foreground. Do not lower opacity on foreground text.",
        good: (
          <div className="flex flex-col">
            <p className="text-sm font-medium">Billing</p>
            <p className="text-sm text-muted-foreground">Invoices and plans</p>
          </div>
        ),
        bad: (
          <div className="flex flex-col">
            <p className="text-sm font-medium">Billing</p>
            <p className="text-sm opacity-50">Invoices and plans</p>
          </div>
        ),
      },
      {
        title: "Rest surfaces on a hairline ring",
        body: "Cards and panels rest on a 1px ring-foreground/10 ring with a light inset highlight along the top edge. Reserve shadows for floating overlays and hover lift. Form fields keep border-input.",
        good: (
          <div className={cn("rounded-xl bg-card p-4 text-sm", hairline)}>
            Resting card
          </div>
        ),
        bad: (
          <div className="rounded-xl bg-card p-4 text-sm shadow-xl">
            Resting card
          </div>
        ),
      },
      {
        title: "Frost floating and layered surfaces",
        body: "Cards are bg-card/70 with backdrop-blur-md. Popovers and dialogs are bg-popover/75 to /80 with backdrop-blur-2xl or 3xl and a soft shadow. Tooltips are the exception: they invert to bg-foreground. Do not use solid fills for layered surfaces.",
        good: (
          <Backdrop>
            <div
              className={cn(
                "rounded-xl bg-card/70 p-4 text-sm backdrop-blur-md",
                hairline
              )}
            >
              Translucent card
            </div>
          </Backdrop>
        ),
        bad: (
          <Backdrop>
            <div className={cn("rounded-xl bg-card p-4 text-sm", hairline)}>
              Solid card
            </div>
          </Backdrop>
        ),
      },
      {
        title: "Use the brand color for the main action",
        body: "The default Button takes --brand and falls back to --primary. Do not pick a green by hand: a theme changes --brand and every main action follows.",
        good: <Button size="sm">Save changes</Button>,
        bad: (
          <button
            type="button"
            className="h-8 rounded-lg bg-green-600 px-3 text-sm font-medium text-white"
          >
            Save changes
          </button>
        ),
      },
    ],
  },
  {
    id: "shape",
    label: "Shape & size",
    rules: [
      {
        title: "Take radius from the scale",
        body: "Buttons, fields and popovers use rounded-lg. Badges, checkboxes and tooltips use rounded-md. Cards and dialogs use rounded-xl. Do not use arbitrary pixel radii.",
        good: (
          <Button variant="outline" size="sm">
            Cancel
          </Button>
        ),
        bad: (
          <button
            type="button"
            className="h-8 rounded-[3px] border px-3 text-sm"
          >
            Cancel
          </button>
        ),
      },
      {
        title: "Size controls on the 36px scale",
        body: "Default controls are h-9. Use h-8 (sm) and h-7 (xs) for dense layouts and h-10 (lg) for emphasis. Controls that sit side by side share one height.",
        good: (
          <div className="flex w-full items-center gap-2">
            <Input className="w-32" placeholder="Name" />
            <Button>Add</Button>
          </div>
        ),
        bad: (
          <div className="flex w-full items-center gap-2">
            <input
              className="h-12 w-32 rounded-lg border bg-background px-3 text-sm"
              placeholder="Name"
            />
            <Button>Add</Button>
          </div>
        ),
      },
      {
        title: "Let the control size its icons",
        body: "Icons are 16px (size-4) in controls, 14px in sm buttons and 12px in xs buttons and badges. Do not set a size on an icon inside a control. Mark it data-icon so the padding adjusts.",
        good: (
          <Button size="sm">
            <PlusIcon data-icon="inline-start" />
            Add member
          </Button>
        ),
        bad: (
          <Button size="sm">
            <PlusIcon data-icon="inline-start" className="size-6" />
            Add member
          </Button>
        ),
      },
    ],
  },
  {
    id: "states",
    label: "States",
    rules: [
      {
        title: "Keep a visible focus ring",
        body: "Every interactive element shows focus-visible:border-ring with focus-visible:ring-3 and ring-ring/50. Never remove an outline without that replacement.",
        good: (
          <button
            type="button"
            className="h-8 rounded-lg border border-ring px-3 text-sm ring-3 ring-ring/50"
          >
            Focused
          </button>
        ),
        bad: (
          <button
            type="button"
            className="h-8 rounded-lg border px-3 text-sm outline-none"
          >
            Focused
          </button>
        ),
      },
      {
        title: "Mark errors with aria-invalid",
        body: "Fields get border-destructive and a ring-destructive/20 ring from aria-invalid. Show the message in text-destructive. Do not paint the border red by hand.",
        good: (
          <div className="flex w-full flex-col gap-1.5">
            <Input aria-invalid defaultValue="not-an-email" />
            <p className="text-sm text-destructive">Enter a valid email.</p>
          </div>
        ),
        bad: (
          <div className="flex w-full flex-col gap-1.5">
            <input
              className="h-9 w-full rounded-lg border border-red-500 bg-background px-3 text-sm"
              defaultValue="not-an-email"
            />
            <p className="text-sm text-red-500">Enter a valid email.</p>
          </div>
        ),
      },
      {
        title: "Dim disabled controls",
        body: "Disabled controls drop to 50% opacity (disabled:opacity-50) and stop reacting to the pointer. Do not swap in a gray fill.",
        good: (
          <Button variant="outline" size="sm" disabled>
            Save
          </Button>
        ),
        bad: (
          <button
            type="button"
            disabled
            className="h-8 rounded-lg bg-neutral-300 px-3 text-sm text-neutral-500"
          >
            Save
          </button>
        ),
      },
      {
        title: "Tint destructive actions",
        body: "The destructive Button is a bg-destructive/10 tint with text-destructive text, and it deepens on hover. Destructive menu items use the same tint. Do not fill it with solid red.",
        good: (
          <Button variant="destructive" size="sm">
            Delete project
          </Button>
        ),
        bad: (
          <button
            type="button"
            className="h-8 rounded-lg bg-red-600 px-3 text-sm font-medium text-white"
          >
            Delete project
          </button>
        ),
      },
    ],
  },
  {
    id: "overlays",
    label: "Overlays",
    rules: [
      {
        title: "Dim the page with a light scrim",
        body: "Dialogs, sheets and drawers sit on bg-black/20 (bg-black/40 in dark mode), and dialogs add backdrop-blur-sm. The page stays visible behind it, softened but not hidden. Do not cover it with a near-opaque fill.",
        good: <Scrim scrim="bg-black/20 backdrop-blur-sm dark:bg-black/40" />,
        bad: <Scrim scrim="bg-black/80" />,
      },
      {
        title: "Inset menu items inside the popup",
        body: "Menus and selects pad the popup with p-1 and highlight each item as its own rounded-md row (px-1.5 py-1, bg-accent on focus). Do not run the highlight edge to edge.",
        good: (
          <div
            className={cn(
              "w-40 rounded-lg bg-popover p-1 text-sm text-popover-foreground",
              hairline
            )}
          >
            <div className="rounded-md bg-accent px-1.5 py-1">Rename</div>
            <div className="rounded-md px-1.5 py-1">Duplicate</div>
          </div>
        ),
        bad: (
          <div
            className={cn(
              "w-40 overflow-hidden rounded-lg bg-popover text-sm text-popover-foreground",
              hairline
            )}
          >
            <div className="bg-accent px-3 py-2">Rename</div>
            <div className="px-3 py-2">Duplicate</div>
          </div>
        ),
      },
    ],
  },
  {
    id: "motion",
    label: "Motion & interaction",
    rules: [
      {
        title: "Animate transform, opacity and shadow",
        body: "Keep transitions between 150ms and 300ms with ease-out. Do not animate width, height or margin.",
        good: (
          <div className="rounded-xl border p-4 text-sm transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-lg">
            Hover me
          </div>
        ),
        bad: (
          <div className="rounded-xl border p-4 text-sm transition-[margin] duration-1000 hover:mt-2">
            Hover me
          </div>
        ),
      },
      {
        title: "Give pressable things spring feedback",
        body: "Buttons and checkboxes press down to scale 0.97 on the shared spring in lib/motion (usePress). Popups fade in from scale 0.94. Do not use slow or linear CSS tweens for these.",
        good: (
          <Button variant="outline" size="sm">
            Press me
          </Button>
        ),
        bad: (
          <button
            type="button"
            className="h-8 rounded-lg border px-3 text-sm transition-transform duration-700 ease-linear active:scale-90"
          >
            Press me
          </button>
        ),
      },
      {
        title: "Respect reduced motion",
        body: "Pair every transform with motion-reduce:transition-none and motion-reduce:hover:translate-y-0. Motion components follow the user setting.",
        good: (
          <div className="rounded-xl border p-4 text-sm transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
            Hover me
          </div>
        ),
        bad: (
          <div className="rounded-xl border p-4 text-sm transition-transform duration-300 hover:-translate-y-1">
            Hover me
          </div>
        ),
      },
    ],
  },
]

const markdown = [
  "# Kumiko design rules",
  "",
  "Follow these rules when building or reviewing Kumiko interfaces.",
  "",
  ...sections.flatMap((s) => [
    `## ${s.label}`,
    ...s.rules.map((r) => `- **${r.title}.** ${r.body}`),
    "",
  ]),
].join("\n")

function Example({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  const Icon = ok ? CheckIcon : XIcon
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p
        className={
          ok
            ? "flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400"
            : "flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400"
        }
      >
        <Icon className="size-4" />
        {ok ? "Correct example" : "Example to avoid"}
      </p>
      <div className="flex min-h-24 items-center rounded-xl border bg-muted/40 p-4">
        {children}
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <div className="flex max-w-4xl flex-col gap-10 py-8 md:pl-6">
      <Rise className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Design skill</h1>
        <p className="text-lg text-muted-foreground">
          The SwiftlyLabs design rules Kumiko follows. Use them to build or
          review an interface so it matches the components.
        </p>
      </Rise>

      <Tabs defaultValue="typography" className="gap-6">
        <TabsList className="w-full group-data-horizontal/tabs:h-auto group-data-horizontal/tabs:min-h-8">
          {sections.map((s) => (
            <TabsTrigger
              key={s.id}
              value={s.id}
              className="min-w-0 flex-auto px-2 py-1 text-center whitespace-normal md:whitespace-nowrap"
            >
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {sections.map((s) => (
          <TabsContent key={s.id} value={s.id}>
            <div className="flex flex-col gap-10">
              {s.rules.map((r) => (
                <section key={r.title} className="flex flex-col gap-3">
                  <h2 className="text-xl font-semibold">{r.title}</h2>
                  <p className="text-sm text-muted-foreground">{r.body}</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Example ok>{r.good}</Example>
                    <Example ok={false}>{r.bad}</Example>
                  </div>
                </section>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          Use the rules with an agent
        </h2>
        <p className="text-sm text-muted-foreground">
          Copy the rules below into your agent instructions or a skill file.
          Then ask it to check any new or changed interface against them.
        </p>
        <CodeView code={markdown} language="markdown" />
      </section>
    </div>
  )
}
