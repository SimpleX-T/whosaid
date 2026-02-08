# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

"Who Said" is a Farcaster Mini App (formerly Frames v2) - a real-time multiplayer trivia game where players guess which KOL (Key Opinion Leader) said an AI-generated impersonation quote. Players compete in pools with ETH entry fees; winners receive prizes distributed via smart contract on Base.

## Commands

```bash
# Development
npm run dev                 # Start dev server (runs scripts/dev.js)
npm run lint                # ESLint

# Database (PostgreSQL + Prisma)
bun run db:generate         # Generate Prisma client
bun run db:push             # Push schema to database
bun run db:seed             # Seed KOLs from scripts/seed-kols.ts
bun run db:studio           # Open Prisma Studio

# Production
npm run build               # Next.js production build
npm run deploy:vercel       # Deploy to Vercel (interactive)
```

## Architecture

### Autonomous Game Agent (`src/lib/agent/`)

The `GameMasterAgent` class is the core autonomous system that runs the entire game loop:

- **gamemaster.ts**: Main orchestrator that runs via `/api/agent/tick`. Handles:
  - Pool creation (on-chain via smart contract + database)
  - Game lifecycle (starting pools when ready, progressing questions)
  - Prize distribution to winners on Base
  - Farcaster post notifications via Neynar

- **question-generator.ts**: Uses OpenAI to generate KOL impersonations by:
  1. Fetching KOL's recent casts from Neynar
  2. Generating a quote in their style via GPT-4o-mini
  3. Selecting distractor options for multiple choice

- **answer-matcher.ts**: Scores answers based on correctness and response time

### Real-time Game Flow

1. Agent creates pool → players join (pay entry fee on-chain)
2. Agent starts game when pool is ready (≥2 players or start time reached)
3. Agent broadcasts questions via Pusher (`pool-${poolId}` channel)
4. Players submit answers via `/api/game/submit-answer`
5. Agent reveals answer, updates scores, broadcasts leaderboard
6. After 10 questions, agent distributes prizes on-chain

### State Management

- **Server**: Prisma models in `prisma/schema.prisma` (Pool, Player, Game, Question, Answer, KOL)
- **Client**: Zustand store in `src/lib/store/game-store.ts` manages game phase, questions, scores
- **Real-time**: `usePusherGame` hook subscribes to Pusher events and updates store

### Key Integrations

- **Smart Contract**: `KOLGamePool` on Base - ABI in `src/lib/contracts/abi.ts`. Agent wallet signs txns for pool creation and prize distribution
- **Neynar**: Farcaster authentication and social features (`src/lib/neynar.ts`)
- **Pusher**: WebSocket channels for real-time game events (`src/lib/pusher.ts`)
- **Upstash Redis**: Key-value store for caching (`src/lib/kv.ts`)

### API Routes

- `/api/agent/tick` - Cron endpoint for agent game loop (protected by AGENT_SECRET)
- `/api/game/*` - Game actions (pools, join, submit-answer, state, results)
- `/api/auth/*` - Farcaster/Neynar authentication flows
- `/api/admin/*` - Admin dashboard endpoints

## Important Patterns

- Database client uses `PrismaPg` adapter with connection pooling (`src/lib/db.ts`)
- Generated Prisma client outputs to `src/generated/prisma/` (gitignored)
- Use `~/*` path alias for imports from `src/` directory
- Environment variables split between `NEXT_PUBLIC_*` (client) and server-only
