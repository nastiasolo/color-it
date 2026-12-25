# Color It

A mobile-first app for colouring in your year, one day at a time. Terms are defined in [CONTEXT.md](CONTEXT.md).

## Run locally

Needs Node 22, pnpm and Docker.

```bash
pnpm install
pnpm db:start   # local Supabase
pnpm db:env     # writes .env.local
pnpm dev        # http://localhost:5173
```

Sign-in codes are not really emailed: read them at http://127.0.0.1:54424.

## Try it offline

Offline use needs the built app, not the dev server:

```bash
pnpm build
pnpm preview    # http://localhost:4173
```

Open it once, then stop the server or turn off the network. Phones allow installing only over HTTPS, so that works after publishing.

## Checks

```bash
pnpm db:test    # who can reach which data, and conflict rules
pnpm build      # types and production build
```

After changing the tables, run `pnpm db:types`. `pnpm db:reset` rebuilds the local database and erases its data.
