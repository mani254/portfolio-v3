# Portfolio Monorepo

An **Nx** + **pnpm** monorepo containing the public portfolio web application, admin console, NestJS backend API, Payload CMS, and shared packages.

## Directory Structure

### Applications (`apps/`)
- **`apps/web` (`@org/web`)**: Public-facing Next.js (App Router) portfolio application with blogs, projects, contact, and AI chat.
- **`apps/admin` (`@org/admin`)**: React 19 + Vite administrative dashboard for managing users, knowledge chunks, and system settings.
- **`apps/api` (`@org/api`)**: NestJS 11 + Fastify backend server with Better Auth, Redis, Socket.IO WebSockets, AI/RAG chat, and MongoDB integration.
- **`apps/cms` (`@org/cms`)**: Payload CMS v3 + Next.js App Router headless CMS for managing tech blogs and media.

### Packages (`packages/`)
- **`packages/shared` (`@org/shared`)**: Universal TypeScript types, DTOs, enums, and pure utilities.
- **`packages/dal` (`@org/dal`)**: Mongoose schemas, models, and data access repositories (exclusively used by `@org/api`).
- **`packages/ui` (`@org/ui`)**: Shared UI component library, design system primitives, and centralized toaster notifications (`notify`).
- **`packages/internal-sdk` (`@org/internal-sdk`)**: Frontend API client, React Query hooks, auth providers, and client-side utilities.
- **`packages/content-renderer` (`@org/content-renderer`)**: Rich content rendering utilities for CMS/blog content.

## Setup & Development

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Validate environment variables**:
   ```bash
   pnpm env:check
   ```

3. **Run all applications in development**:
   ```bash
   pnpm dev
   ```

4. **Run individual applications**:
   - `pnpm dev:web` — Public Next.js frontend
   - `pnpm dev:admin` — Admin dashboard
   - `pnpm dev:api` — NestJS backend API
   - `pnpm dev:cms` — Payload CMS

## Common Scripts
- `pnpm build` — Build all projects (`nx run-many -t build`)
- `pnpm typecheck` — Run TypeScript typechecking across all projects
- `pnpm test` — Run tests across all projects
- `pnpm lint` — Run ESLint across the workspace
- `pnpm format` — Format files with Prettier via Nx
- `pnpm graph` — Visualize the Nx dependency graph
