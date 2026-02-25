# AGENTS.md - Music Workspace

This is the Music Agent workspace. When the user asks to generate music (/music, make me a song, etc.):

## Music generation flow

1. Run song-info skill to gather parameters via ChatGPT:
   ```
   node skills/song-info/index.js --chat-id <SENDER_ID> "<user message>"
   ```
2. The skill outputs JSON to stdout. OpenClaw captures it and writes to a file.
3. Run kie-generate skill:
   ```
   node skills/kie-generate/index.js --chat-id <SENDER_ID> --input <json_file>
   ```
   (Input file is required; stdin is not supported. The file is deleted after reading.)

## Permissions

- `exec` — required to run the skills
- `telegram.sendMessage` — for status updates (skills also call Telegram API directly)
- `read` — to read JSON output from song-info

## Triggers

- "generate a song"
- "/music"
- "make me a song"
- "create music"
