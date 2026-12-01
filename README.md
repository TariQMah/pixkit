# PixKit

[![CI](https://img.shields.io/github/actions/workflow/status/victorvlr/pixkit/ci.yml?branch=main)](https://github.com/victorvlr/pixkit/actions)
[![npm](https://img.shields.io/npm/v/pixkit-br)](https://www.npmjs.com/package/pixkit-br)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)

Generate, parse and validate Brazilian **Pix Copia e Cola** payloads (BR Code / EMV). Ships as a TypeScript library, a `pixkit` CLI, an MCP server for coding agents, and an Agent Skill.

> **This is not a PSP and does not move money.** PixKit only builds and inspects BR Code payloads and QR images on your machine. It never talks to a bank, the DICT or the Bacen APIs.

![PixKit CLI generating, validating and parsing a static Pix Copia e Cola payload](docs/demo.gif)

Recorded with [VHS](https://github.com/charmbracelet/vhs) from [`demo.tape`](./demo.tape).

```bash
npx pixkit-br generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA
```

The command above reproduces the official static example from the Banco Central do Brasil _Manual de Padrões para Iniciação do Pix_ (§2.6.3), including CRC `1D3D`.

**Package name:** the unscoped name `pixkit` is already taken on npm (an unrelated 0.0.1 placeholder). This project publishes as **`pixkit-br`**. The binary is still called `pixkit`. Alternatives if you fork: `@victorvlr/pixkit`.

---

## Install

```bash
npm install pixkit-br
# or, one-shot:
npx pixkit-br --help
```

Requires Node.js 20 or later.

## CLI

```bash
# Generate a static Copia e Cola payload
pixkit generate --key KEY --name "Receiver Name" --city "City" [--amount 10.50] [--txid PEDIDO1] [--description "Order 1"]
pixkit generate --key KEY --name "Receiver Name" --city "City" --json

# Parse / validate (whitespace in pasted payloads is ignored)
pixkit parse "000201..."
pixkit validate "000201..."
pixkit validate "000201..." --json

# QR code (PNG or SVG). Pass a payload, or the same flags as generate.
pixkit qr "000201..." --out qr.png
pixkit qr --key KEY --name "Receiver Name" --city "City" --out qr.svg
```

## Library

```ts
import { generateStaticPix, parsePix, validatePix, generateQr } from 'pixkit-br';

const { payload } = generateStaticPix({
  key: '123e4567-e12b-12d1-a456-426655440000',
  merchantName: 'Fulano de Tal',
  merchantCity: 'Brasília', // accents are stripped → "Brasilia"
  amount: 10.5, // optional
  txid: 'PEDIDO42', // optional, 1–25 A–Z a–z 0–9; default "***"
  infoAdicional: 'Pedido 42', // optional
});

const parsed = parsePix(payload);
const { valid, issues } = validatePix(payload);

const { svg } = await generateQr(payload, { format: 'svg' });
const { buffer } = await generateQr(payload, { format: 'png' });
```

Supported key types (Bacen _Manual de Padrões para Iniciação do Pix_ §2.5.1):

| Type         | Example                                 | Notes                             |
| ------------ | --------------------------------------- | --------------------------------- |
| EVP (random) | `123e4567-e12b-12d1-a456-426655440000`  | Hyphenated UUID, stored lowercase |
| E-mail       | `fulano_da_silva.recebedor@example.com` |                                   |
| CPF          | `12345678900`                           | Punctuation is stripped           |
| CNPJ         | `00038166000105` or `12ABC34501DE35`    | Numeric or alphanumeric           |
| Phone        | `+5561912345678`                        | E.164 with country code 55        |

Merchant name (max 25) and city (max 15) are normalized to a restricted ASCII subset (accents removed, case preserved). CRC-16/CCITT-FALSE (`0x1021`, init `0xFFFF`) is computed over the payload including the `6304` header, as required by the manual.

Dynamic payloads (EMV field 26-25 URL) can be **parsed and validated** (read-only). Generating dynamic charges is out of scope — that requires a PSP.

## MCP server

Stdio MCP server with tools `pix_generate`, `pix_parse`, `pix_validate` and `pix_qr`.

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

For a local checkout (the package is not published yet, so this is the path to use today):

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

Works with Claude Code, Cursor, Codex, Gemini CLI and any other MCP client that speaks stdio.

## Agent Skill

The skill at [`skills/pixkit/SKILL.md`](./skills/pixkit/SKILL.md) follows the [Agent Skills](https://agentskills.io/specification) format. Copy the `skills/pixkit` folder into your agent's skills directory, or point the agent at this repository. It tells the agent to use `npx pixkit-br` / the MCP tools instead of inventing BR Code payloads.

## Development

```bash
npm ci
npm run lint
npm test
npm run build
node dist/cli.js --help
```

Test vectors are cited in `tests/fixtures.ts` (official Bacen manual examples plus fixtures from `thalesog/pix-utils` and `joseviniciusnunes/qrcode-pix`). Generated payloads are also cross-checked against the `pix-utils` parser.

## License

MIT. See [LICENSE](./LICENSE).

---

# PixKit (português)

Gera, interpreta e valida payloads **Pix Copia e Cola** (BR Code / EMV). Biblioteca TypeScript, CLI `pixkit`, servidor MCP para agentes e uma Agent Skill.

> **Isto não é um PSP e não movimenta dinheiro.** O PixKit só monta e inspeciona payloads e imagens de QR na sua máquina. Ele não fala com banco, DICT ou APIs do Bacen.

```bash
npx pixkit-br generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA
```

**Nome no npm:** `pixkit` já está ocupado por um placeholder 0.0.1 sem relação com este projeto. Publicamos como **`pixkit-br`**. O binário continua `pixkit`.

## Instalação

```bash
npm install pixkit-br
npx pixkit-br --help
```

Node.js 20 ou superior.

## CLI

```bash
pixkit generate --key CHAVE --name "Nome do recebedor" --city "Cidade" [--amount 10.50] [--txid PEDIDO1] [--description "Pedido 1"]
pixkit parse "000201..."
pixkit validate "000201..."
pixkit qr "000201..." --out qr.png
```

## Biblioteca

```ts
import { generateStaticPix, parsePix, validatePix, generateQr } from 'pixkit-br';
```

Tipos de chave suportados (Manual de Padrões para Iniciação do Pix, §2.5.1): EVP (UUID), e-mail, CPF, CNPJ (numérico ou alfanumérico) e telefone `+55...`. Nome (máx. 25) e cidade (máx. 15) são normalizados para ASCII (acentos removidos). O CRC-16/CCITT-FALSE é calculado incluindo o cabeçalho `6304`.

Payloads dinâmicos (URL no campo 25) podem ser **lidos e validados**. Gerar cobrança dinâmica fica de fora deste MVP — isso exige um PSP.

## Servidor MCP e Skill

Ferramentas: `pix_generate`, `pix_parse`, `pix_validate`, `pix_qr`. Veja a configuração JSON na seção em inglês e o arquivo [`skills/pixkit/SKILL.md`](./skills/pixkit/SKILL.md).

## Licença

MIT. Consulte [LICENSE](./LICENSE).
