---
name: pixkit
description: Generate, parse and validate Brazilian Pix Copia e Cola (BR Code / EMV) payloads and QR codes using the pixkit-br CLI or MCP tools. Use when the user asks for a Pix QR code, Copia e Cola payload, BR Code, CRC of a Pix string, or to check a Pix key / static charge. Does not move money and is not a PSP.
license: MIT
metadata:
  author: victorvlr
  version: '0.1.0'
  npm: pixkit-br
  github: https://github.com/victorvlr/pixkit
---

# PixKit

Build and inspect Brazilian Pix BR Code payloads locally. Never invent a payload or CRC by hand — always call PixKit.

PixKit is **not a PSP** and **does not move money**. It does not call banks, the DICT or Bacen APIs. Dynamic charges (PSP location URLs) can be parsed, not created. Funds paid to a generated payload land in the bank/PSP account that owns the Pix key; withdrawal (saque) is done in that institution's app, not here.

The package is **not on npm yet**. Install and run from GitHub today. After publication, `npm install pixkit-br` and `npx pixkit-br` will work.

## Preferred interface

If the `pixkit` MCP server is available, call these tools:

- `pix_generate` — static payload from `key`, `merchantName`, `merchantCity`, optional `amount`, `txid`, `infoAdicional`
- `pix_parse` — break a Copia e Cola string into fields (static or dynamic)
- `pix_validate` — CRC, required fields, sizes, key format
- `pix_qr` — SVG (default) or PNG data URL

Otherwise run the CLI. **Today** (from GitHub):

```bash
# Project install (prepare script builds dist; binaries pixkit and pixkit-br become available)
npm install github:victorvlr/pixkit

npx pixkit-br generate --key KEY --name "Receiver Name" --city "City" [--amount 10.50] [--txid PEDIDO1] [--description "Order 1"]
npx pixkit-br parse "000201..."
npx pixkit-br validate "000201..."
npx pixkit-br qr "000201..." --out qr.png
```

One-shot, without a project install:

```bash
npx -y --package github:victorvlr/pixkit pixkit-br generate --key KEY --name "Receiver Name" --city "City"
```

After the package is published to npm, the same commands work as `npx pixkit-br ...` (or `npm install pixkit-br`). After a local install, `npx pixkit generate ...` also works because the binary name is `pixkit`.

## Key formats (Bacen manual §2.5.1)

- EVP / random key: hyphenated UUID, e.g. `123e4567-e12b-12d1-a456-426655440000` (lowercased)
- E-mail: `fulano_da_silva.recebedor@example.com` (lowercased)
- CPF: 11 digits (`12345678900`); punctuation is stripped. Bare 11 digits are CPF, not phone.
- CNPJ: 14 digits (`00038166000105`) or alphanumeric (`12ABC34501DE35`)
- Phone: E.164 with country 55, e.g. `+5561912345678`

Merchant name is limited to 25 characters and city to 15, after ASCII normalization (accents removed). Additional info is also normalized to ASCII. Amounts are positive, use `.`, and have at most 2 decimal places; `0` / negative / extra decimals are rejected. If the user omits `txid`, PixKit emits `***` as required when the transaction id is unused.

## Installing the MCP server

### Claude Code / Cursor / other stdio MCP clients

**Today** (works before the npm release). Add to `.mcp.json`, `.cursor/mcp.json`, `claude_desktop_config.json`, or the client's equivalent:

```json
{
  "mcpServers": {
    "pixkit": {
      "command": "npx",
      "args": ["-y", "--package", "github:victorvlr/pixkit", "pixkit-mcp"]
    }
  }
}
```

After publication, you can use `"args": ["-y", "--package", "pixkit-br", "pixkit-mcp"]`.

For a local clone after `npm install && npm run build`:

```json
{
  "mcpServers": {
    "pixkit": {
      "command": "node",
      "args": ["/absolute/path/to/pixkit/dist/mcp.js"]
    }
  }
}
```

Restart the agent after saving the config.

### This skill

Copy the `skills/pixkit/` directory (this `SKILL.md` plus the parent folder name `pixkit`) into the agent's skills path:

- Claude Code: `~/.claude/skills/pixkit/` or `.claude/skills/pixkit/` in a repo
- Cursor / Codex / Gemini CLI / other Agent Skills clients: the project's skills directory documented by that tool

## Response style

- Return the exact payload string produced by PixKit. Do not recompute the CRC yourself.
- When showing a QR, use `pix_qr` or `pixkit qr --out`.
- If validation fails, show the issue list (`code` + `message`) and propose a fix.
- Refuse to "confirm a payment" or "send a Pix". Point the user to their bank or PSP to pay or withdraw.
