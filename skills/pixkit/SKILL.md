---
name: pixkit
description: Generate, parse and validate Brazilian Pix Copia e Cola (BR Code / EMV) payloads and QR codes using the pixkit-br CLI or MCP tools. Use when the user asks for a Pix QR code, Copia e Cola payload, BR Code, CRC of a Pix string, or to check a Pix key / static charge. Does not move money and is not a PSP.
license: MIT
metadata:
  author: victorvlr
  version: '0.1.0'
  npm: pixkit-br
---

# PixKit

Build and inspect Brazilian Pix BR Code payloads locally. Never invent a payload or CRC by hand — always call PixKit.

PixKit is **not a PSP** and **does not move money**. It does not call banks, the DICT or Bacen APIs. Dynamic charges (PSP location URLs) can be parsed, not created.

## Preferred interface

If the `pixkit` MCP server is available, call these tools:

- `pix_generate` — static payload from `key`, `merchantName`, `merchantCity`, optional `amount`, `txid`, `infoAdicional`
- `pix_parse` — break a Copia e Cola string into fields (static or dynamic)
- `pix_validate` — CRC, required fields, sizes, key format
- `pix_qr` — SVG (default) or PNG data URL

Otherwise run the CLI with `npx` (package name is `pixkit-br`; the binary is `pixkit`):

```bash
npx pixkit-br generate --key KEY --name "Receiver Name" --city "City" [--amount 10.50] [--txid PEDIDO1] [--description "Order 1"]
npx pixkit-br parse "000201..."
npx pixkit-br validate "000201..."
npx pixkit-br qr "000201..." --out qr.png
```

After a local install, `npx pixkit generate ...` also works because the binary name is `pixkit`.

## Key formats (Bacen manual §2.5.1)

- EVP / random key: hyphenated UUID, e.g. `123e4567-e12b-12d1-a456-426655440000`
- E-mail: `fulano_da_silva.recebedor@example.com`
- CPF: 11 digits (`12345678900`); punctuation is stripped
- CNPJ: 14 digits (`00038166000105`) or alphanumeric (`12ABC34501DE35`)
- Phone: E.164 with country 55, e.g. `+5561912345678`

Merchant name is limited to 25 characters and city to 15, after ASCII normalization (accents removed). If the user omits `txid`, PixKit emits `***` as required when the transaction id is unused.

## Installing the MCP server

### Claude Code / other stdio MCP clients

Add to the MCP config (`claude_desktop_config.json`, `.mcp.json`, or the client's equivalent):

```json
{
  "mcpServers": {
    "pixkit": {
      "command": "npx",
      "args": ["-y", "--package", "pixkit-br", "pixkit-mcp"]
    }
  }
}
```

If that invocation does not start the server, point at the binary or a local build:

```json
{
  "mcpServers": {
    "pixkit": {
      "command": "npx",
      "args": ["-y", "pixkit-mcp"]
    }
  }
}
```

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

### Cursor

Open Cursor MCP settings and add the same `npx -y --package pixkit-br pixkit-mcp` server as above, or add it to `.cursor/mcp.json`.

### Codex and other coding-agent CLIs

Register a stdio MCP server named `pixkit` with command `npx` and args `["-y", "--package", "pixkit-br", "pixkit-mcp"]` (or `node dist/mcp.js` from a clone). Restart the agent after saving the config.

### This skill

Copy the `skills/pixkit/` directory (this `SKILL.md` plus the parent folder name `pixkit`) into the agent's skills path:

- Claude Code: `~/.claude/skills/pixkit/` or `.claude/skills/pixkit/` in a repo
- Cursor / Codex / Gemini CLI / other Agent Skills clients: the project's skills directory documented by that tool

## Response style

- Return the exact payload string produced by PixKit. Do not recompute the CRC yourself.
- When showing a QR, use `pix_qr` or `pixkit qr --out`.
- If validation fails, show the issue list (`code` + `message`) and propose a fix.
- Refuse to "confirm a payment" or "send a Pix". Point the user to their bank or PSP.
