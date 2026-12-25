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

## Checks

```bash
pnpm db:test    # who can reach which data, and conflict rules
pnpm build      # types and production build
```

After changing the tables, run `pnpm db:types`. `pnpm db:reset` rebuilds the local database and erases its data.
