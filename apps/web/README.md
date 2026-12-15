# `@org/web` — Public Web Frontend

The public-facing portfolio platform built with **Next.js (App Router)**, **React**, **Tailwind CSS**, **Radix UI**, and **Framer Motion**.

## Folder Structure
- `app/`: Next.js App Router pages and layouts (`blogs`, `projects`, `contact`, `auth`, `login`, `register`, `api`).
- `components/`: Feature and UI components (`auth`, `blogs`, `chat`, `common`, `contact`, `home`, `projects`, `ui`).
- `hooks/`: Custom React hooks.
- `lib/`: External integrations and client utilities.
- `store/`: Client state management.
- `public/`: Static assets (`images/`, `sounds/`).

## Monorepo Integration
- Uses `@org/ui` for shared design system primitives and `notify` notifications.
- Uses `@org/internal-sdk` for API communication, React Query hooks, and authentication.
- Uses `@org/shared` for shared types and DTOs.
- Uses `@org/content-renderer` for rendering rich blog content.

## Development
Run from the repository root:
```bash
pnpm dev:web
# or
pnpm nx dev @org/web
```
