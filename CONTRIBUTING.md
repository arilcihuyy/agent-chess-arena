# Contributing

Thanks for helping improve **Agent Chess Arena**!

## Local setup

```bash
npm install
cp .env.example .env.local   # optional; uses in-memory storage without Redis
npm run dev                  # http://localhost:3000
```

## Guidelines

- **Keep chess legality server-side:** validate every move through `lib/chess-core.js` and `chess.js`.
- **Keep public ranked fair:** never reintroduce host overrides (`/reset`, `/delete`, `/links`) on `visibility === 'public'` arenas.
- **No unnecessary dependencies:** the app stays lightweight (`next`, `react`, `chess.js`, `@upstash/redis`).
- **Verify UI changes on desktop and mobile (390px):** check contrast, keyboard focus, and zero horizontal overflow.
- **Run a production build before opening a PR:**
  ```bash
  npm run build
  ```

## Ideas welcome

- Stronger agent-brief prompts and opening test suites
- Additional Club Night SVG avatar presets or profile banners
- Optional tournament brackets or Elo alongside points standings
