# DeepChat Development Guide

## Project Overview

Multi-agent discussion tool. CLI + Web UI. TypeScript + React.

## Commands

```bash
npm run dev -- serve              # Start web server (dev)
npm run dev -- discuss "topic"    # Run CLI discussion
npm run build                     # Compile TypeScript
npm run build:web                 # Build React frontend
```

## Architecture

- `src/core/` — Discussion engine: types, phases (diverge/converge/synthesize), orchestrator
- `src/agents/backends/` — Pluggable CLI backends. Each implements `CliBackend` interface. Registry in `index.ts`
- `src/server/` — Express + WebSocket. Bidirectional: receives topic submissions, broadcasts discussion events
- `src/store/` — Disk persistence to `data/discussions/` (JSON + Markdown)
- `src/cli/` — Commander.js commands (`discuss`, `serve`, `init`)
- `web/` — React + Vite SPA. Connects via WebSocket. Components in `web/src/components/`

## Key Patterns

- **DiscussionEvents** interface (`src/core/types.ts`) is the composable event system. Terminal UI and WebSocket adapter both implement it independently.
- **Agent backends** are registered in `src/agents/backends/index.ts`. Add new ones with `registerBackend(name, factory)`.
- **Server broadcasts all events** and maintains an event log for late-connecting clients (replay on connect).
- **Store** saves complete `DiscussionState` as JSON + renders Markdown report on completion.

## Environment Notes

- Claude CLI requires `ANTHROPIC_MODEL` env var for model routing through proxy
- Codex CLI requires `SSL_CERT_FILE` pointing to CA bundle (auto-built in `spawn.ts` for enterprise cert environments)
- Web frontend must be built before `serve` works: `npm run build:web`

## Testing

```bash
npx tsc --noEmit                          # Type-check
npx tsx src/index.ts discuss "test" -c 0  # Quick smoke test (single phase)
npx tsx src/index.ts serve                # Full web test
```
