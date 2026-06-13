# DeepChat Development Guide

## Project Overview

Multi-agent discussion tool with CLI and Web UI. TypeScript + React.

DeepChat runs several role-specific agents through a diverge -> converge -> synthesize workflow, streams discussion events over WebSocket, and persists completed discussions as JSON plus Markdown.

## Commands

```bash
npm run dev -- serve              # Start web server (dev)
npm run dev -- discuss "topic"    # Run CLI discussion
npm run build                     # Compile TypeScript
npm run build:web                 # Build React frontend
npx tsc --noEmit                  # Type-check only
```

Do not restart a running `serve` process unless the user asks for it.

## Architecture

- `src/core/` - Discussion engine: types, prompts, phases, orchestrator
- `src/agents/backends/` - Pluggable model backends: local CLIs and API providers
- `src/server/` - Express + WebSocket server; receives topic submissions and broadcasts discussion events
- `src/store/` - Disk persistence to `data/discussions/` as JSON + Markdown
- `src/cli/` - Commander.js commands (`discuss`, `serve`, `init`)
- `src/report/` - Markdown report rendering
- `src/ui/` - Terminal progress UI
- `web/` - React + Vite SPA; components in `web/src/components/`

## Key Patterns

- `DiscussionEvents` in `src/core/types.ts` is the composable event surface. Terminal UI and WebSocket adapters implement it independently.
- Agent backends are registered in `src/agents/backends/index.ts`.
- `createBackend(agent)` receives the full `AgentConfig`, so backend implementations can read `backend`, `provider`, `model`, `baseURL`, `apiKeyEnv`, and role metadata.
- Server broadcasts all events and maintains an in-memory event log for late-connecting clients.
- Store saves complete `DiscussionState`; generated files under `data/` are runtime artifacts and ignored by git.
- Build output under `dist/` and `web/dist/` is generated and ignored by git.

## Backend Modes

Local CLI backends:

- `claude` - Claude Code CLI
- `codex` - Codex CLI

API-key backends:

- `deepseek` - DeepSeek OpenAI-compatible API, default env `DEEPSEEK_API_KEY`
- `kimi` / `moonshot` - Moonshot/Kimi OpenAI-compatible API, default env `KIMI_API_KEY` or `MOONSHOT_API_KEY`
- `minimax` - MiniMax OpenAI-compatible API, default env `MINIMAX_API_KEY`
- `gemini` - Gemini OpenAI-compatible API, default env `GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`
- `api` / `custom` - custom OpenAI-compatible provider; requires `baseURL`, `model`, and usually `apiKeyEnv`

Example custom provider:

```json
{
  "id": "custom-agent",
  "name": "Custom Agent",
  "backend": "custom",
  "provider": "my-provider",
  "baseURL": "https://api.example.com/v1",
  "apiKeyEnv": "MY_PROVIDER_API_KEY",
  "model": "my-chat-model",
  "role": "participant",
  "systemPrompt": "You are a focused domain expert."
}
```

## Agent Roles

- `role: "participant"` joins diverge and converge phases.
- `role: "synthesizer"` writes the final synthesis only.
- If no synthesizer is configured, synthesis falls back to the first configured agent.

Default agents live in `configs/default-agents.json`. API examples live in `configs/api-agents.example.json`.

## Environment Notes

- Claude CLI may require `ANTHROPIC_MODEL` for model routing through the local proxy setup.
- Codex CLI uses `SSL_CERT_FILE` when needed; `spawn.ts` auto-builds a CA bundle for enterprise cert environments.
- API providers use environment variables such as `DEEPSEEK_API_KEY`, `KIMI_API_KEY`, `MINIMAX_API_KEY`, and `GEMINI_API_KEY`.
- Web frontend must be built before production `serve` works: `npm run build:web`.

## Testing

```bash
npx tsc --noEmit
npm run build
npm run build:web
npm run dev -- discuss "test" -c 0
```

Prefer static checks and isolated commands while a user discussion is running. Restart the dev server only when explicitly requested.
