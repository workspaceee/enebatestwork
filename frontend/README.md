# NemX SPA (React + TypeScript + Vite)

```bash
yarn install
yarn start       # dev server on :3000; /api and /media are proxied (see vite.config.ts)
yarn typecheck   # tsc --noEmit
yarn test        # vitest (src/lib/logic.test.ts)
yarn build       # production build to dist/, which Laravel serves as the SPA shell
```

- `src/lib/api.ts`: fetch client (same-origin cookies, CSRF header, one retry on 419, error envelope to `ApiError`).
- `src/lib/store.tsx`: cart (localStorage, offer id and quantity only), region/currency preferences, session, toasts.
- `src/pages/*`: routes. Everything except Home is lazy-loaded.
- `src/features/keys/ScratchCard.tsx`: scratch-to-reveal key card. The code is requested from the server on the first scratch.
- The styles come from `../eneba-design-tokens/dist` (imported as `@tokens`) plus `src/styles/*.css`.
