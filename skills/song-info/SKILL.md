---
name: song-info
version: 1.0.0
description: Gather song parameters via OpenAI for kie.ai
runtime: node.js
entry: index.js
triggers:
  - "generate a song"
  - "generate a song"
  - "/music"
  - "make me a song"
  - "create music"
permissions:
  - "exec"
  - "telegram.sendMessage"
  - "read"
---

# song-info

Uses OpenAI to turn natural language into structured kie.ai Suno API parameters. Outputs JSON to stdout for OpenClaw to pass to kie-generate.

## Usage

```
node index.js --chat-id <CHAT_ID> "<user message>"
```
