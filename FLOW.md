# Music Generation Flow

Flow diagram for the music generation pipeline.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         TELEGRAM (User sends message)                            │
│                                                                                  │
│   User: "make me a rock song"                                                    │
│   Chat ID: 7066309475                                                            │
└────────────────────────────────┬────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         OPENCLAW (Orchestrator)                                  │
│                                                                                  │
│   • Main agent receives message, delegates to music-agent                        │
│   • music-agent = agent with this workspace (D:\OpenClaw\music)                  │
│   • Skills: song-info, kie-generate (invoked by agent, not subagents)           │
└────────────────────────────────┬────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 1: song-info (skill)                                                       │
│                                                                                  │
│  Invocation:                                                                     │
│    node skills/song-info/index.js --chat-id <CHAT_ID> "<user message>"           │
│                                                                                  │
│  Input:  chatId, message text                                                    │
│  Flow:   message → gatherSongInfo() → ChatGPT → params object                   │
│  Output: JSON to stdout (line 40)                                                │
│                                                                                  │
│    { prompt, style, title, negativeTags, audioWeight, styleWeight, ... }         │
└────────────────────────────────┬────────────────────────────────────────────────┘
                                  │
                                  │  stdout
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  OPENCLAW (internal)                                                             │
│                                                                                  │
│  • Captures song-info stdout                                                     │
│  • Writes to file: <workspace>/{name}_input.json (e.g. reggae_rap_input.json)    │
└────────────────────────────────┬────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  STEP 2: kie-generate (skill)                                                    │
│                                                                                  │
│  Invocation:                                                                     │
│    node skills/kie-generate/index.js --chat-id <CHAT_ID> --input <json_file>     │
│                                                                                  │
│  Input:  chatId, --input file path (required; stdin not supported)               │
│  Flow:   readParams() → read file → delete file → kie.ai API → poll → download   │
│  Output: MP3s in outputs/, metadata in outputs-meta/                             │
│                                                                                  │
│  • Input file is deleted after reading                                           │
│  • Tracks named: {taskId}_1.mp3, {taskId}_2.mp3                                 │
│  • Metadata: outputs-meta/{taskId}.txt (prompt, style, weights, model, etc.)     │
│  • Music facts sent every 8s while waiting (from facts.js)                        │
└────────────────────────────────┬────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         TELEGRAM (User receives)                                 │
│                                                                                  │
│   • "Your song is cooking..."                                                    │
│   • Music facts while waiting                                                    │
│   • Audio track 1, track 2                                                       │
│   • "Done! Sent 2 track(s)."                                                     │
└─────────────────────────────────────────────────────────────────────────────────┘
```

