# DeepChat

Multi-agent discussion CLI & Web UI — let AI agents explore topics through **diverge → converge → synthesize**.

## Features

- **Multi-Agent Discussion**: Multiple AI agents with distinct personas debate a topic
- **Pluggable Backends**: Claude Code CLI and Codex CLI, extensible via registry
- **Discussion Flow**: Diverge (independent exploration) → Converge (multi-round critique) → Synthesize (final integration)
- **Web UI**: Real-time timeline view, topic input, discussion history
- **CLI**: Full-featured command-line interface with terminal progress indicators
- **Local Storage**: All discussions saved as JSON + Markdown reports

## Quick Start

```bash
npm install
npm run build:web

# Web UI mode (recommended)
npx tsx src/index.ts serve

# CLI mode
npx tsx src/index.ts discuss "Should we use microservices or a monolith?"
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
├── agents/backends/   # Pluggable CLI backends (Claude, Codex)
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
    "id": "analyst",
    "name": "The Analyst",
    "backend": "claude",
    "systemPrompt": "You are a rigorous analytical thinker..."
  },
  {
    "id": "creative",
    "name": "The Creative",
    "backend": "codex",
    "systemPrompt": "You are a creative lateral thinker..."
  }
]
```

Supported backends: `claude` (Claude Code CLI), `codex` (Codex CLI). Custom backends can be registered via `registerBackend()`.

## Requirements

- Node.js 22+
- [Claude Code CLI](https://claude.ai/claude-code) and/or [Codex CLI](https://github.com/openai/codex) installed and authenticated

## Development

```bash
npm install
cd web && npm install && cd ..
npm run build:web    # Build frontend
npm run dev -- serve # Run server in dev mode
```

## License

MIT
