---
name: kie-generate
version: 1.0.0
description: Generate music via kie.ai Suno API
runtime: node.js
entry: index.js
permissions:
  - "exec"
  - "telegram.sendMessage"
---

# kie-generate

Generates music using the kie.ai Suno API. Invoked by the agent after song-info produces the JSON parameters.

## Usage

```
node index.js --chat-id <CHAT_ID> --input <json_file>
```

Reads the JSON file from song-info, deletes it, submits to kie.ai, polls until completion, downloads audio, and sends tracks to Telegram.
