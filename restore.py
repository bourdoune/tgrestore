import json
import subprocess
import time
from tqdm import tqdm

JSON_PATH = "result.json"
CHAT = "chat_username_or_id"

ACCOUNT_A_NAME = "AccountA Name"

proc = subprocess.Popen(
    ["node", "mtproto_sender.js", CHAT],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    text=True
)

with open(JSON_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

messages = [
    m for m in data["messages"]
    if m["type"] == "message"
]

messages.sort(key=lambda x: x["date"])

for msg in tqdm(messages):

    text = ""
    if isinstance(msg.get("text"), str):
        text = msg.get("text")
    elif isinstance(msg.get("text"), list):
        parts = []
        for p in msg["text"]:
            if isinstance(p, str):
                parts.append(p)
            elif isinstance(p, dict):
                parts.append(p.get("text", ""))
        text = "".join(parts)

    payload = {
        "account": "A" if msg.get("from") == ACCOUNT_A_NAME else "B",
        "text": text,
        "file": msg.get("file")
    }

    proc.stdin.write(json.dumps(payload) + "\n")
    proc.stdin.flush()

    proc.stdout.readline()

    time.sleep(0.15)
