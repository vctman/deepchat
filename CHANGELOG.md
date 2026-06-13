# Changelog

## 0.2.0 - 2026-06-13

### Added

- Added a configurable discussion setup flow in the Web UI.
- Added a modal-based model and role configuration panel with enabled model selection, API key, base URL, model name, role prompts, and per-role model assignment.
- Added OpenAI-compatible API backends for DeepSeek, Kimi/Moonshot, MiniMax, Gemini, and custom providers.
- Added streaming message events from agent backends through the WebSocket server to the Web UI.
- Added participant and synthesizer roles so synthesis can be assigned to a dedicated agent.
- Added `configs/api-agents.example.json` with API provider examples.
- Added `AGENTS.md` as the canonical development guide.

### Changed

- Updated default agents to use role-specific discussion prompts and a dedicated synthesis editor.
- Updated reports, history, and headers to show participant and synthesizer model/provider metadata.
- Updated Claude and Codex CLI backends to parse streaming JSON output where available.
- Updated `CLAUDE.md` to point to `AGENTS.md` instead of duplicating project instructions.
- Updated README documentation for API providers, roles, and environment variables.

### Fixed

- Prevented API keys from being persisted or broadcast by sanitizing agent configs before storing or sending discussion state.
- Improved frontend handling of streamed drafts so partial output appears before the final message arrives.
