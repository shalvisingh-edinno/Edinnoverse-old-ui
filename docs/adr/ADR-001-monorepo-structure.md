# ADR-001 — Monorepo Structure

## Status
Accepted — W1 Day 1

## Decision
pnpm workspaces monorepo with:
- apps/web       — Next.js 14 student UI (FE1)
- apps/admin     — Next.js 14 teacher/admin UI (FE2)
- services/api   — NestJS API (BE)
- services/realtime — NestJS WebSocket (BE)
- packages/ui    — Shared React components
- packages/types — Shared TypeScript types
- packages/config — Design tokens + config

## Reasons
- Single repo for atomic commits across FE + BE
- Shared packages avoid type drift
- pnpm workspaces for fast installs + hoisting

## Agreed by
FE1 + FE2 — Apr 20, 2026
