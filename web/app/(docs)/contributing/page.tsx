import { Rise } from "@/components/docs/rise"

const code =
  "rounded-md bg-accent px-1.5 py-0.5 font-mono text-[0.9em] text-foreground"
const block =
  "overflow-x-auto rounded-lg bg-accent p-4 font-mono text-sm leading-relaxed"

export default function Page() {
  return (
    <div className="flex max-w-4xl flex-col gap-10 py-8 md:pl-6">
      <Rise className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Contributing</h1>
        <p className="text-lg text-muted-foreground">
          How to change Kumiko: set up, add a component or docs page, validate,
          and open a pull request.
        </p>
      </Rise>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          Before you start
        </h2>
        <p className="text-muted-foreground">
          For anything bigger than a small fix, open an issue first and agree on
          scope and API before writing code. Small fixes and docs tweaks can go
          straight to a pull request.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">1. Setup</h2>
        <pre className={block}>
          <code>{`cd web && npm install\ncd .. && kura dev`}</code>
        </pre>
        <p className="text-muted-foreground">
          <a
            href="https://github.com/swiftly-headquarters/kura"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            Kura
          </a>{" "}
          runs Vite and the Go server together with{" "}
          <code className={code}>kura dev</code>. Open{" "}
          <code className={code}>localhost:8080</code>, not the Vite port, so
          the page and the API share one origin. Without Kura, run{" "}
          <code className={code}>npm run dev</code> in{" "}
          <code className={code}>web</code> and{" "}
          <code className={code}>go run . -dev</code> in{" "}
          <code className={code}>server</code>, then open the same address.
          Re-run <code className={code}>npm install</code> in{" "}
          <code className={code}>web</code> after a rebase that changes{" "}
          <code className={code}>web/package.json</code>.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          2. Pick the change type
        </h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
          <li>
            <strong className="text-foreground">Component:</strong>{" "}
            <code className={code}>web/components/ui/</code>
          </li>
          <li>
            <strong className="text-foreground">Block:</strong>{" "}
            <code className={code}>web/components/blocks/</code>, then list it
            in <code className={code}>web/lib/docs/blocks.ts</code> and{" "}
            <code className={code}>web/registry.json</code>
          </li>
          <li>
            <strong className="text-foreground">Docs only:</strong> demos and
            props under <code className={code}>web/docs/</code>, pages under{" "}
            <code className={code}>web/app/</code>, and{" "}
            <code className={code}>web/lib/docs/</code>. A new page also needs a
            route in <code className={code}>web/App.tsx</code> and a title in{" "}
            <code className={code}>web/App.tsx</code> and{" "}
            <code className={code}>server/site.go</code>.
          </li>
          <li>
            <strong className="text-foreground">Server or API:</strong>{" "}
            <code className={code}>server/</code>. Every route is also a gRPC
            method. After changing one, run{" "}
            <code className={code}>npm run sdk</code> in{" "}
            <code className={code}>web</code> and commit{" "}
            <code className={code}>server/api.proto</code> with{" "}
            <code className={code}>web/lib/sdk</code>.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          3. Add a component
        </h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-muted-foreground">
          <li>
            Write the component in{" "}
            <code className={code}>web/components/ui/</code> on Base UI and
            Motion. Use <code className={code}>cn()</code> for class names and
            the theme tokens (<code className={code}>bg-primary</code>,{" "}
            <code className={code}>text-muted-foreground</code>) instead of raw
            colors.
          </li>
          <li>
            Add a demo at{" "}
            <code className={code}>
              web/docs/demos/&lt;slug&gt;/default.tsx
            </code>
            . Start the file with a <code className={code}>{"// title:"}</code>{" "}
            line.
          </li>
          <li>
            Add props in{" "}
            <code className={code}>web/docs/props/&lt;slug&gt;.json</code>.
          </li>
          <li>
            Add an entry to{" "}
            <code className={code}>web/lib/docs/components.ts</code> and set{" "}
            <code className={code}>visual</code> to match whether the demo
            renders a preview.
          </li>
          <li>
            Add the item to <code className={code}>web/registry.json</code>,
            then run <code className={code}>npm run registry:build</code> in{" "}
            <code className={code}>web</code>. This writes{" "}
            <code className={code}>web/public/r/*.json</code>. Commit the
            generated files with your change.
          </li>
          <li>
            Run <code className={code}>npm run docs</code> in{" "}
            <code className={code}>web</code>. This rebuilds{" "}
            <code className={code}>server/dist/docs.json</code>, the data the
            server sends to the page. The file is not committed. The dev command
            runs it once at startup, so run it again after you edit a demo or
            its props.
          </li>
        </ol>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          4. Validate before opening a pull request
        </h2>
        <pre className={block}>
          <code>{`cd web && npm run typecheck && npm test && npm run format\ncd ../server && go vet ./... && go test ./...`}</code>
        </pre>
        <p className="text-muted-foreground">
          Run <code className={code}>npm run build</code> in{" "}
          <code className={code}>web</code> once to check the production build.
          Check the change in the browser at the widths it affects, including
          mobile. Confirm keyboard use and focus, and check that the component
          still works with reduced motion on.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">
          5. Open the pull request
        </h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
          <li>
            Branch from <code className={code}>main</code>.
          </li>
          <li>
            Describe what changed, why, and how you tested it. Add screenshots
            for visual changes.
          </li>
          <li>
            After review starts, add follow-up commits rather than force-pushing
            rewritten history.
          </li>
        </ul>
      </section>
    </div>
  )
}
