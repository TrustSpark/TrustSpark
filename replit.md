# TrustSpark - Dating App

## Overview

TrustSpark is a mobile-first dating application focused on meaningful connections based on shared values and trust. The app features profile verification, value-based matching with compatibility scores, swipeable card-based discovery, real-time chat with AI integration, and a modern mobile UI with gesture-based interactions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with CSS variables for theming, shadcn/ui component library (Radix UI primitives)
- **Animations**: Framer Motion for swipe gestures and card animations
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite with path aliases (@/, @shared/, @assets/)

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: REST endpoints under `/api/*` prefix
- **Authentication**: Replit Auth (OpenID Connect) with Passport.js
- **Session Management**: Express sessions stored in PostgreSQL via connect-pg-simple

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` with models split into `shared/models/`
- **Migrations**: Drizzle Kit (`npm run db:push`)

### Key Data Models
- **users**: Core user identity from Replit Auth
- **sessions**: Session storage for authentication
- **profiles**: Extended user profiles (age, location, bio, interests, values, verification status)
- **matches**: Swipe interactions and match status tracking
- **conversations/messages**: Chat history for AI-assisted messaging

### Authentication Flow
- Replit Auth handles OAuth via `/api/login` and `/api/logout`
- Protected routes use `isAuthenticated` middleware
- User data accessed via `req.user.claims.sub` for user ID

### API Route Structure
- Routes defined in `shared/routes.ts` with Zod schemas for type-safe contracts
- Server routes registered in `server/routes.ts`
- Replit integrations (auth, chat, image generation) in `server/replit_integrations/`

### Build Process
- Development: `npm run dev` (Vite dev server with Express backend)
- Production: `npm run build` (Vite for client, esbuild for server bundling)
- Output: `dist/public` for client assets, `dist/index.cjs` for server

## External Dependencies

### Database
- PostgreSQL via `DATABASE_URL` environment variable
- Required tables: users, sessions, profiles, matches, conversations, messages

### AI Services (Replit AI Integrations)
- OpenAI API for chat streaming (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`)
- Image generation via gpt-image-1 model
- Batch processing utilities for rate-limited API calls

### Authentication
- Replit OpenID Connect (`ISSUER_URL` defaults to `https://replit.com/oidc`)
- `SESSION_SECRET` for session encryption
- `REPL_ID` for OAuth client identification

### External Assets
- DiceBear Avatars API for default user avatars
- Google Fonts (DM Sans, Outfit, Fira Code, Geist Mono)
- Unsplash for prototype imagery