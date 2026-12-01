# PixKit

[![CI](https://img.shields.io/github/actions/workflow/status/victorvlr/pixkit/ci.yml?branch=main)](https://github.com/victorvlr/pixkit/actions)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)

Generate, parse and validate Brazilian **Pix Copia e Cola** payloads (BR Code / EMV). Ships as a TypeScript library, a `pixkit` CLI, an MCP server for coding agents, and an Agent Skill.

> **This is not a PSP and does not move money.** PixKit only builds and inspects BR Code payloads and QR images on your machine. It never talks to a bank, the DICT or the Bacen APIs. Money received on a Pix key is withdrawn from the bank or PSP that holds that key — not from this tool.

![PixKit CLI generating, validating and parsing a static Pix Copia e Cola payload](docs/demo.gif)

Recorded with [VHS](https://github.com/charmbracelet/vhs) from [`demo.tape`](./demo.tape).

**Install today** (the package is not on npm yet; `npx pixkit-br` will work after publication):

```bash
npm install github:victorvlr/pixkit
```

Then:

```bash
npx pixkit-br generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA
```

The command above reproduces the official static example from the Banco Central do Brasil _Manual de Padrões para Iniciação do Pix_ (§2.6.3), including CRC `1D3D`.

One-shot, without adding a dependency:

```bash
npx -y --package github:victorvlr/pixkit pixkit-br generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA
```

**Package name:** the unscoped name `pixkit` is already taken on npm (an unrelated 0.0.1 placeholder). This project will publish as **`pixkit-br`**. The binary is still called `pixkit` (`pixkit-br` is an alias). After the npm release you will be able to run `npm install pixkit-br` and `npx pixkit-br`. Alternatives if you fork: `@victorvlr/pixkit`.

The library is **ESM-only** (`import` from `pixkit-br`). There is no CommonJS `require()` export.

Requires Node.js 20 or later.

---

## Install

```bash
# Now (from GitHub; the `prepare` script builds `dist` so the CLI works):
npm install github:victorvlr/pixkit

# After the package is published to npm:
# npm install pixkit-br
# npx pixkit-br --help
```

## CLI

```bash
# Generate a static Copia e Cola payload
npx pixkit-br generate --key KEY --name "Receiver Name" --city "City" [--amount 10.50] [--txid PEDIDO1] [--description "Order 1"]
npx pixkit-br generate --key KEY --name "Receiver Name" --city "City" --json

# Parse / validate. Quote the payload, or paste it unquoted —
# pieces split by the shell are joined with spaces (names like "Fulano de Tal" survive).
npx pixkit-br parse "000201..."
npx pixkit-br validate "000201..."
npx pixkit-br validate "000201..." --json

# QR code (PNG or SVG). Pass a payload, or the same flags as generate.
npx pixkit-br qr "000201..." --out qr.png
npx pixkit-br qr --key KEY --name "Receiver Name" --city "City" --out qr.svg
```

If the package is installed in the project, `npx pixkit` and `npx pixkit-br` are equivalent.

## Library

```ts
import { generateStaticPix, parsePix, validatePix, generateQr } from 'pixkit-br';

const { payload } = generateStaticPix({
  key: '123e4567-e12b-12d1-a456-426655440000',
  merchantName: 'Fulano de Tal',
  merchantCity: 'Brasília', // accents are stripped → "Brasilia"
  amount: 10.5, // optional; positive, at most 2 decimal places
  txid: 'PEDIDO42', // optional, 1–25 A–Z a–z 0–9; default "***"
  infoAdicional: 'Pedido 42', // optional
});

const parsed = parsePix(payload);
const { valid, issues } = validatePix(payload);

const { svg } = await generateQr(payload, { format: 'svg' });
const { buffer } = await generateQr(payload, { format: 'png' });
```

Supported key types (Bacen _Manual de Padrões para Iniciação do Pix_ §2.5.1):

| Type         | Example                                 | Notes                                              |
| ------------ | --------------------------------------- | -------------------------------------------------- |
| EVP (random) | `123e4567-e12b-12d1-a456-426655440000`  | Hyphenated UUID, stored lowercase                  |
| E-mail       | `fulano_da_silva.recebedor@example.com` | Normalized to lowercase                            |
| CPF          | `12345678900`                           | Punctuation is stripped; bare 11 digits = CPF      |
| CNPJ         | `00038166000105` or `12ABC34501DE35`    | Numeric or alphanumeric                            |
| Phone        | `+5561912345678`                        | E.164 with country code 55 (`+55` or leading `55`) |

Merchant name (max 25) and city (max 15) are normalized to a restricted ASCII subset (accents removed, case preserved). Additional info is also stripped to ASCII. CRC-16/CCITT-FALSE (`0x1021`, init `0xFFFF`) is computed over the payload including the `6304` header, as required by the manual. Amounts use a `.` decimal separator, at most two fraction digits, no leading zeros; `0` and negative values are rejected (field 54 is omitted when no amount is given).

Dynamic payloads (EMV field 26-25 URL) can be **parsed and validated** (read-only). Generating dynamic charges is out of scope — that requires a PSP.

## MCP server

Stdio MCP server with tools `pix_generate`, `pix_parse`, `pix_validate` and `pix_qr`.

**Today** (install from GitHub — this is the config that works before the npm release):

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

Add that to Claude Code's MCP config (`.mcp.json` or the client's equivalent), Cursor's `.cursor/mcp.json`, or any other stdio MCP client. After the npm release you can switch the package argument to `pixkit-br`.

For a local checkout after `npm install && npm run build`:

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

The skill at [`skills/pixkit/SKILL.md`](./skills/pixkit/SKILL.md) follows the [Agent Skills](https://agentskills.io/specification) format. Copy the `skills/pixkit` folder into your agent's skills directory, or point the agent at this repository. It tells the agent to use the GitHub install / `npx pixkit-br` (after publication) / the MCP tools instead of inventing BR Code payloads.

## FAQ

### How do I withdraw the money? / Como sacar?

PixKit does not hold a balance and cannot transfer or withdraw funds. A payment made to a payload you generated is credited to the bank or PSP account that owns the Pix key you put in `--key`. To withdraw (sacar) or transfer that money, use that institution's app or branch — the same way you would for any other Pix credit.

## Development

```bash
npm ci
npm run lint
npm test
npm run build
node dist/cli.js --help
```

Test vectors are cited in `tests/fixtures.ts` (official Bacen manual examples plus fixtures from `thalesog/pix-utils` and `joseviniciusnunes/qrcode-pix`). Generated payloads are cross-checked against the `pix-utils` parser and an independent Python EMV/CRC reference under `tests/reference/`. QR PNGs are decoded with jsQR (and `zbarimg` when installed).

## License

MIT. See [LICENSE](./LICENSE).

---

# PixKit (português)

Gera, interpreta e valida payloads **Pix Copia e Cola** (BR Code / EMV). Biblioteca TypeScript, CLI `pixkit`, servidor MCP para agentes e uma Agent Skill.

> **Isto não é um PSP e não movimenta dinheiro.** O PixKit só monta e inspeciona payloads e imagens de QR na sua máquina. Ele não fala com banco, DICT ou APIs do Bacen. O valor recebido numa chave Pix é sacado no banco ou PSP dono dessa chave — não neste programa.

**Instalação hoje** (o pacote ainda não está no npm; `npx pixkit-br` passa a funcionar após a publicação):

```bash
npm install github:victorvlr/pixkit
```

Depois:

```bash
npx pixkit-br generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA
```

Sem adicionar o pacote como dependência:

```bash
npx -y --package github:victorvlr/pixkit pixkit-br generate \
  --key 123e4567-e12b-12d1-a456-426655440000 \
  --name "Fulano de Tal" \
  --city BRASILIA
```

**Nome no npm:** `pixkit` já está ocupado por um placeholder 0.0.1 sem relação com este projeto. Publicaremos como **`pixkit-br`**. O binário continua `pixkit`. A biblioteca é somente ESM (`import`, sem `require()`). Node.js 20 ou superior.

## CLI

```bash
npx pixkit-br generate --key CHAVE --name "Nome do recebedor" --city "Cidade" [--amount 10.50] [--txid PEDIDO1] [--description "Pedido 1"]
npx pixkit-br parse "000201..."
npx pixkit-br validate "000201..."
npx pixkit-br qr "000201..." --out qr.png
```

## Biblioteca

```ts
import { generateStaticPix, parsePix, validatePix, generateQr } from 'pixkit-br';
```

Tipos de chave suportados (Manual de Padrões para Iniciação do Pix, §2.5.1): EVP (UUID, minúsculo), e-mail (minúsculo), CPF, CNPJ (numérico ou alfanumérico) e telefone `+55...`. Nome (máx. 25), cidade (máx. 15) e descrição são normalizados para ASCII (acentos removidos). O CRC-16/CCITT-FALSE é calculado incluindo o cabeçalho `6304`. Valor com ponto, até 2 casas; `0` e negativos são rejeitados.

Payloads dinâmicos (URL no campo 25) podem ser **lidos e validados**. Gerar cobrança dinâmica fica de fora deste MVP — isso exige um PSP.

## Servidor MCP e Skill

Ferramentas: `pix_generate`, `pix_parse`, `pix_validate`, `pix_qr`. Hoje, configure o MCP com `npx -y --package github:victorvlr/pixkit pixkit-mcp` (veja o JSON na seção em inglês). Após a publicação no npm, troque o pacote por `pixkit-br`. Skill: [`skills/pixkit/SKILL.md`](./skills/pixkit/SKILL.md).

## Como sacar?

O PixKit não guarda saldo e não transfere dinheiro. O pagamento cai na conta do banco/PSP dono da chave Pix usada em `--key`. O saque é feito no aplicativo ou agência dessa instituição.

## Licença

MIT. Consulte [LICENSE](./LICENSE).
