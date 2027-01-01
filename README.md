# Color It

A mobile-first app for colouring in your year, one day at a time. Terms are defined in [CONTEXT.md](CONTEXT.md).

## Screenshots

| <img src="docs/screenshots/home.png" width="240" alt="Home screen with four trackers"> | <img src="docs/screenshots/year.png" width="240" alt="Mood tracker with the year 2026 colored in"> | <img src="docs/screenshots/day.png" width="240" alt="List of colors for June 14"> |
| :---: | :---: | :---: |
| **All trackers.** Each card shows a miniature of the year. Color in today with one tap, and drag the cards to reorder them. | **The whole year.** Months are columns and days are rows. The arrows open earlier years. | **Any day.** Tap a square to choose, change or clear its color. Future days can't be colored. |

| <img src="docs/screenshots/templates.png" width="240" alt="List of ready-made tracker ideas"> | <img src="docs/screenshots/edit.png" width="240" alt="Form with the tracker's name and colors"> | <img src="docs/screenshots/share.png" width="240" alt="Picture of the year ready to share"> |
| :---: | :---: | :---: |
| **New tracker.** Start from scratch or from one of six ideas, such as coffee, mood or sleep. | **Your own colors.** Rename a tracker and set up to 12 colors with their meanings. Removed colors stay on past days. | **Share.** Turn the year into a picture sized for Stories. Phones open the share menu, computers download the file. Day counts can be added to the picture. |

**Stats** on a tracker's page shows how many days of the open year each color was used.

Sign-in needs only an email address: the app sends a 6-digit code, so there is no password.

<img src="docs/screenshots/sign-in.png" width="240" alt="Sign-in screen with an email field">

The screenshots use made-up data.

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
