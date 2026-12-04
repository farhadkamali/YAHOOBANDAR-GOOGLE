# Yahoo bandar

Bilingual Persian (RTL) and English (LTR) messenger web application rewritten from the original Android Jetpack Compose client into React, TypeScript, Tailwind CSS, and an Express API proxy server.

## Features

- Persian and English interface with automatic RTL/LTR direction switching.
- Registration, 6-digit email verification, and sign-in screens.
- Messenger workspace with Chats, Friends, Public/Private Rooms, Groups, and Account Profile.
- Private conversations, room chats, and group chats with member management.
- Image, audio, and document attachment uploads (`<= 10 MB`) and inline previews.
- Local session persistence and profile avatar/display name preferences.

## Development & Build

- `npm install` — Install dependencies
- `npm run dev` — Start Express + Vite development server on port `3000`
- `npm run build` — Type-check and build production bundle to `dist/`
- `npm run start` — Serve production build and `/api/*` proxy via `node server.ts`
- `npm run lint` — Run ESLint across TypeScript/React sources

## Backend Proxy

Requests to `/api/*` are proxied by `server.ts` to `https://farhadkamalii.ir/api/` (configurable via `YAHOO_BANDAR_API_BASE`) to avoid browser CORS issues and forward Bearer authentication and multipart media uploads.
