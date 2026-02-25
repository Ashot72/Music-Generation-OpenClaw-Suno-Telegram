#### 🚀 Chat-Driven Music Generation Using OpenClaw, Suno, and Telegram

You can create a full song just by chatting in Telegram. Type something like “make me a rock song” and OpenClaw turns your message into a music request. It sends it to Suno through [kie.ai](https://kie.ai/) and generates a complete track with vocals and instruments. While waiting, the bot shares music facts and lets you keep chatting.

OpenClaw (formerly MolBot and Clawdbot) is an agent that runs on your computer: it uses chat (Telegram, Discord, WhatsApp) as an interface but executes real actions such as printing, running scripts, accessing files, etc.

The music app runs in its own workspace separate from the main OpenClaw setup. It has its own docs, flow, and agents, so you can change triggers, permissions, and development without affecting the main agent.

Our app is two OpenClaw skills that work together: song-info skill turns your request into song parameters (lyrics, style, title) using GPT and outputs JSON and kie-generate skill takes that JSON, calls the KIE/Suno API to generate the audio (typically two tracks per request), and sends the result to Telegram.

Actually, you can test it from anywhere in the world using Telegram, as long as your Telegram is connected to the internet, your home PC is on, Windows is not in sleep mode, and the gateway is running.


#### 👉 Links & Resources

- [OpenClaw](https://openclaw.ai/)  
- [Telegram](https://telegram.org/)  
- [Suno](https://suno.com/)  
- [Kie.ai](https://kie.ai/)
- [OpenClaw Telegram Printing](https://github.com/Ashot72/OpenClaw-Telegram-Printing)  
- [Suno Music Studio](https://github.com/Ashot72/Suno-Music-Studio)  

---

You have to watch the video to understand how to run the app (skills).

#### 🚀 Clone and Run

```bash
# Clone the repository
git clone https://github.com/Ashot72/Music-Generation-OpenClaw-Suno-Telegram

# Navigate into the project directory
cd Music-Generation-OpenClaw-Suno-Telegram

# Copy .env.example to create a new .env file, then add your keys.
cp .env.example .env

# Install dependencies (each skill has its own node_modules)
cd skills/song-info && npm install
cd ../kie-generate && npm install

```

📺 **Video** [Watch on YouTube](https://youtu.be/eCnMB7s3C6Y) 