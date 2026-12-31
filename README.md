# n8n-nodes-kanti-tts

**Your workflow can talk.** Turn any text into a WAV file and send it to Telegram, Slack, WhatsApp or a phone call. The whole English voice is 254 KB and runs inside n8n: no API key, no price per character.

[![Three new orders came in this morning, says a small orange face](https://raw.githubusercontent.com/kantiai/n8n-nodes-kanti-tts/main/assets/card.png)](https://kantiai.com/?utm_source=n8n&utm_medium=listing)

[Type a sentence and hear it](https://kantiai.com/?utm_source=n8n&utm_medium=listing) · [All toolkits](https://github.com/kantiai/kanti-sdk)

## Install

In n8n, open **Settings > Community nodes > Install** and enter `n8n-nodes-kanti-tts`.

## Your first spoken message

1. Copy this workflow and paste it into an empty n8n canvas with Ctrl+V or Cmd+V.

   ```json
   {
     "nodes": [
       { "name": "Start", "type": "n8n-nodes-base.manualTrigger", "typeVersion": 1, "position": [240, 300], "parameters": {} },
       { "name": "Kanti Tiny TTS", "type": "n8n-nodes-kanti-tts.kantiTts", "typeVersion": 1, "position": [480, 300], "parameters": { "text": "Your morning report is ready." } }
     ],
     "connections": { "Start": { "main": [[{ "node": "Kanti Tiny TTS", "type": "main", "index": 0 }]] } }
   }
   ```

2. Press **Execute workflow**, open the node and play the file under **Binary**.
3. Put `{{ $json.summary }}` into **Text** to speak the result of the node before it.

An AI Agent can use the node as a tool too: connect it under **Tool** and the agent can speak.

## Fields

| Field | |
|---|---|
| Text | English text of any length |
| Put Output File in Field | Name of the binary field, `data` unless you change it |
| File Name | `kanti.wav` unless you change it |
| Seed | Changes the delivery a little. The same text and seed always sound the same. |

The node also returns `kanti.durationSeconds`, `kanti.sampleRate` (24000) and `kanti.bytes`.

## Compatibility

Runs on n8n for Node.js 20 and newer, on Linux, macOS and Windows. The node has no dependencies, reads no files and opens no connections.

## Build

```sh
npm install && npm test
```

The test speaks 50 reference sentences and compares every sample.

## Licence

Apache-2.0, with `NOTICE` and `CMUDICT-LICENSE`
