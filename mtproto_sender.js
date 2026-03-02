import readline from "readline";
import fs from "fs";
import path from "path";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";

const apiId = 123456;        // my.telegram.org
const apiHash = "API_HASH";

const sessionA = new StringSession("SESSION_STRING_A");
const sessionB = new StringSession("SESSION_STRING_B");

const MEDIA_DIR = "./media";

const clientA = new TelegramClient(sessionA, apiId, apiHash, {
  connectionRetries: 5
});

const clientB = new TelegramClient(sessionB, apiId, apiHash, {
  connectionRetries: 5
});

await clientA.start();
await clientB.start();

const chatInput = process.argv[2];
const chat = await clientA.getEntity(chatInput);

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function safeSend(client, payload) {
  while (true) {
    try {
      if (payload.file) {
        const filePath = path.join(MEDIA_DIR, payload.file);

        if (!fs.existsSync(filePath)) {
          console.log("missing file:", filePath);
          return;
        }

        const ext = path.extname(filePath).toLowerCase();

        if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
          await client.sendFile(chat, {
            file: filePath,
            caption: payload.text || ""
          });

        } else if ([".mp4", ".mov", ".mkv"].includes(ext)) {
          await client.sendFile(chat, {
            file: filePath,
            caption: payload.text || "",
            supportsStreaming: true
          });

        } else if (ext === ".ogg") {
          await client.sendFile(chat, {
            file: filePath,
            voiceNote: true
          });

        } else if ([".mp3", ".m4a"].includes(ext)) {
          await client.sendFile(chat, {
            file: filePath
          });

        } else {
          await client.sendFile(chat, {
            file: filePath,
            caption: payload.text || ""
          });
        }

      } else if (payload.text) {
        await client.sendMessage(chat, {
          message: payload.text
        });
      }

      return;

    } catch (e) {
      if (e.errorMessage && e.errorMessage.includes("FLOOD_WAIT")) {
        const wait = parseInt(e.errorMessage.split("_").pop()) || 3;
        console.log("FloodWait", wait);
        await sleep(wait * 1000);
      } else {
        console.log("Send error:", e.message);
        return;
      }
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  terminal: false
});

rl.on("line", async line => {
  try {
    const payload = JSON.parse(line);
    const client = payload.account === "A" ? clientA : clientB;

    await safeSend(client, payload);

    process.stdout.write("ok\n");
  } catch {
    process.stdout.write("err\n");
  }
});
