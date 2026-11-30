# Kumiko

Components built on Base UI and Motion, for SwiftlyLabs: the component docs, example blocks, a page builder, a theme creator and the shadcn registry at `/r/{name}.json`. Set up from the [Kura](https://github.com/swiftly-headquarters/kura) `web` template.

| Folder   | What |
| -------- | ---- |
| `server` | Go server on [minato](https://github.com/swiftly-headquarters/minato). One binary serves REST, gRPC and gRPC-web on one port, the MCP server at `/mcp`, and the built web app with the registry. |
| `web`    | React app built with Vite and React Router. It calls the server through the gRPC-web client in `web/lib/sdk`, generated from `server/api.proto`. The components, blocks, demos and `registry.json` live here, at the same paths as before, so the registry output is unchanged. |

## How the docs data gets to the server

`web/scripts/docs-data.ts` reads the demos, props tables, `registry.json`, `public/r` and the component sources (with the TypeScript parser, for the builder presets). It writes `server/dist/docs.json`. `npm run dev` and `npm run build` run it first. The server embeds the file and serves it over gRPC (`kumiko.v1.App`: `GetCatalog`, `GetComponent`, `GetPresets`, `GetRegistryItem`; REST under `/api/*`, OpenAPI at `/openapi.json`) and through the MCP tools. In `-dev` the server rereads it from disk when it changes, so `npm run docs` is enough after editing a demo.

## Development

```bash
cd web && npm install
kura dev                         # Vite and the server together; open http://localhost:8080
```

Without Kura: `npm run dev` in `web` and `go run . -dev` in `server`. After changing routes in `server/`, regenerate the contract and the client and commit both (`kura dev` does this on save):

```bash
cd web && npm run sdk            # writes server/api.proto and web/lib/sdk
```

Checks: `npm run typecheck` and `npm test` in `web`, `go test ./...` in `server`.

## Registry

```bash
cd web && npm run registry:build # registry.json -> public/r
```

Add components to your app with `npx shadcn@latest add https://kumiko.swiftlylabs.net/r/button.json`.

## Production

```bash
cd web && npm run build          # docs.json and the web app into server/dist, embedded in the binary
go build -o out ./server         # one binary; listens on $PORT, default 8080
```

`railpack.json` does the same in [Railpack](https://railpack.com); `kura build` runs it.
