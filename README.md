# Kumiko

Components built on Base UI and Motion, for SwiftlyLabs. This Next.js app holds the component docs, example blocks, and a page builder. It uses shadcn/ui for the base components.

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Scripts

- `npm run dev`: start the dev server.
- `npm run build`: build for production.
- `npm run start`: serve the production build.
- `npm run lint`: run ESLint.
- `npm run typecheck`: run `tsc --noEmit`.
- `npm run format`: format `.ts` and `.tsx` files with Prettier.
- `npm run registry:build`: build the shadcn registry.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
