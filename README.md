# DeepChat

Multi-agent discussion CLI & Web UI — let AI agents explore topics through **diverge → converge → synthesize**.

## Features

- **Multi-Agent Discussion**: Multiple AI agents with distinct personas debate a topic
- **Pluggable Backends**: local agent CLIs plus API-key providers through OpenAI-compatible endpoints
- **Discussion Flow**: Diverge (independent exploration) → Converge (multi-round critique) → Synthesize (final integration)
- **Web UI**: Real-time timeline view, topic input, discussion history
- **CLI**: Full-featured command-line interface with terminal progress indicators
- **Local Storage**: All discussions saved as JSON + Markdown reports

## Quick Start

```bash
npm install
npm run build:web

# Web UI mode (recommended)
npm run dev -- serve

# CLI mode
npm run dev -- discuss "Should we use microservices or a monolith?"
```

## Commands

```bash
# Start Web UI server — discuss topics from the browser
deepchat serve [--port 3210]

# Run a discussion from CLI
deepchat discuss <topic> [options]
  -a, --agents <file>        Path to agents config JSON
  -c, --converge-rounds <n>  Number of converge rounds (default: 2)
  -o, --output <dir>         Output directory for report
  --web                      Also open Web UI in browser
  --verbose                  Show full agent responses in terminal

# Create a default agents config file
deepchat init
```

## Architecture

```
src/
├── agents/backends/   # Pluggable backends (Claude/Codex CLI, API providers)
├── cli/               # Commander.js CLI commands
├── core/              # Discussion engine (types, phases, orchestrator)
├── server/            # Express + WebSocket server
├── store/             # Local disk persistence
├── report/            # Markdown report generator
└── ui/                # Terminal progress UI

web/                   # React + Vite frontend
├── src/components/    # Timeline, AgentCard, Header, etc.
├── src/hooks/         # WebSocket state management
└── src/styles/        # Minimal CSS
```

## Agent Configuration

Default agents are in `configs/default-agents.json`. Create your own:

```json
[
  {
    "id": "strategist",
    "name": "The Strategist",
    "backend": "claude",
    "role": "participant",
    "systemPrompt": "You are a strategic analyst..."
  },
  {
    "id": "synthesizer",
    "name": "The Synthesis Editor",
    "backend": "claude",
    "role": "synthesizer",
    "systemPrompt": "You are a neutral synthesis editor..."
  }
]
```

Agents with `role: "participant"` join the diverge and converge phases. A single `role: "synthesizer"` agent can be configured to write the final synthesis without participating in the earlier debate. If no synthesizer is configured, DeepChat falls back to the first agent for synthesis.

Supported local CLI backends: `claude` (Claude Code CLI), `codex` (Codex CLI). Additional backends can be registered via `registerBackend()`.

### API Provider Backends

DeepChat also supports API-key model providers via the Vercel AI SDK and OpenAI-compatible chat endpoints.

Built-in API backend names:

| Backend | Default model | API key env |
|---|---|---|
| `deepseek` | `deepseek-chat` | `DEEPSEEK_API_KEY` |
| `kimi` / `moonshot` | `kimi-k2.5` | `KIMI_API_KEY` or `MOONSHOT_API_KEY` |
| `minimax` | `MiniMax-M2` | `MINIMAX_API_KEY` |
| `gemini` | `gemini-2.5-flash` | `GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY` |
| `custom` | configured per agent | configured per agent |

Example:

```json
{
  "id": "deepseek-strategist",
  "name": "DeepSeek Strategist",
  "backend": "deepseek",
  "model": "deepseek-chat",
  "role": "participant",
  "systemPrompt": "You are a strategic analyst..."
}
```

Custom OpenAI-compatible provider:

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

See `configs/api-agents.example.json` for a mixed-provider example.

## Requirements

- Node.js 22+
- [Claude Code CLI](https://claude.ai/claude-code) and/or [Codex CLI](https://github.com/openai/codex) installed and authenticated

## Development

```bash
npm install
npm run build:web    # Build frontend (installs web deps + vite build)
npm run dev -- serve # Run server in dev mode (alias: npm run serve)
```

## License

MIT
