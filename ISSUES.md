# Starter issues

These are ready to be copied into GitHub as soon as the repository exists. Suggested labels are in brackets. Keep each issue small enough for a first-time contributor. Cite a real source when adding a new test vector — never invent a Bacen "official" payload.

## 1. Python port of the core library `[help wanted]`

Port `generateStaticPix`, `parsePix`, `validatePix` and `crc16ccitt` to Python (stdlib + optional `qrcode`). Mirror the TypeScript tests in `tests/fixtures.ts`, including the official Bacen static payload (`…63041D3D`) and the current official dynamic example (`…630464E4`). Ship as `src/python/` or a sibling package, with `pytest`. Acceptance: `pytest` green and a generated static payload identical to `node dist/cli.js generate` for the Bacen example inputs.

## 2. Next.js example `[good first issue]`

Add `examples/nextjs` (App Router) that calls `generateStaticPix` on the server and shows the Copia e Cola plus a PNG/SVG QR. Use only test keys. Document `npm run dev` in the example README. Acceptance: the page renders the official-example payload and a scannable QR.

## 3. React Native / Expo example `[good first issue]`

Add `examples/react-native` that generates a payload and displays a QR (e.g. `react-native-qrcode-svg`). Document Expo Go setup. Acceptance: README steps work on a fresh Expo project; no native bank SDK.

## 4. More fixtures from later Bacen manuals `[good first issue]`

The current official PDF also contains composite / recurrence examples (CRC `F2DA`, `2875`, `FB42` in §2.8+). Extract the **full** payloads from the official PDF (do not type them from memory), add them to `tests/fixtures.ts` with a source comment (manual section + version), and assert `parsePix` / `validatePix` / CRC. Acceptance: each new vector has a citation and a passing test.

## 5. Stricter txid and amount validation `[good first issue]`

`txid` already allows `A–Z a–z 0–9` only (manual §2.6.2). Add clearer error messages, a `--strict` CLI flag, and tests for length 26, empty string vs `***`, and lowercase/uppercase mix. Optionally warn when amount has more than two decimal places before rounding. Acceptance: new tests in `tests/generate.test.ts` and `tests/validate.test.ts`.

## 6. Optional CPF / CNPJ check digits `[good first issue]`

Today we only check format (11 digits / 14 digits or alphanumeric), because the manual’s format examples are not necessarily valid check-digit numbers. Add `validateCpfCheckDigits` / `validateCnpjCheckDigits` behind an option (`{ checkDigits: true }` and CLI `--check-digits`). Default remains format-only. Cite Receita Federal’s check-digit algorithm. Acceptance: format-only still accepts `12345678900`; strict mode rejects it; a known valid CPF/CNPJ passes.

## 7. Portuguese and English CLI / error i18n `[good first issue]`

Add `pt-BR` messages for CLI errors and `validatePix` issue texts, selected by `--locale pt-BR` or `PIXKIT_LOCALE`. Keep English as default. Acceptance: `pixkit validate --locale pt-BR` prints Portuguese issue messages; tests cover at least CRC mismatch and invalid key.

## 8. GitHub Action to validate payloads in a repo `[help wanted]`

A reusable action (e.g. `.github/actions/validate-pix`) that reads payloads from a file or a PR comment and runs `pixkit validate`. Fail the job on invalid CRC. Document usage in `CONTRIBUTING.md`. Acceptance: a workflow in this repo uses the action on a fixture file and stays green.

## 9. Point of Initiation Method flag `[good first issue]`

Allow `generateStaticPix({ pointOfInitiationMethod: '11' | '12' })` and a CLI `--poi 11|12` to emit EMV field 01. Default remains “omit field 01”, matching the official static example. Acceptance: a test shows field `010211` or `010212` in the payload and a valid CRC.

## 10. Postal code (EMV 61) and MCC helpers `[good first issue]`

`parsePix` already exposes `postalCode`. Add optional `postalCode` / `merchantCategoryCode` on generate (CLI `--cep`, `--mcc`) with length checks (CEP 8 digits; MCC 4 digits). Acceptance: tests for include/omit and invalid lengths.

## 11. Browser bundle / zero-dependency CRC demo `[good first issue]`

Document how to use `generateStaticPix` + `generateQr` in a browser (no Node `fs`). If needed, split `qr.ts` so PNG generation can use a browser-friendly path. A small `examples/browser/index.html` is enough. Acceptance: opening the HTML file (or a static server) produces a payload and a QR without a backend.

## 12. Dynamic payload documentation and URL checks `[good first issue]`

Improve `parsePix` for field 26-25: reject protocol prefixes more clearly, expose host vs path, and document that generation of dynamic payloads is intentionally out of scope. Add tests using the official dynamic example in `tests/fixtures.ts`. Acceptance: README section + two tests (valid URL, URL with `https://` warning).

## 13. Pretty terminal QR (optional dependency) `[good first issue]`

`pixkit qr --terminal` prints a scannable ASCII/UTF-8 QR using a small optional dependency, in addition to `--out`. Useful for the README GIF. Acceptance: flag documented; test asserts non-empty stdout; default behavior unchanged.

## 14. TypeScript examples in the README for parse output `[good first issue]`

Add a short “parse output shape” section with a real annotated JSON of the official static payload (kind, key, keyType, merchantName, city, txid, crcValid). Keep EN + PT. Acceptance: the JSON in the README matches `pixkit parse` for that payload.

## 15. CONTRIBUTING translation review and issue templates in Portuguese `[good first issue]`

Review `CONTRIBUTING.md` and add a Portuguese version of the GitHub issue templates (or bilingual labels in the existing YAML). Acceptance: a first-time Portuguese-speaking contributor can open a bug report entirely in PT-BR without missing required fields.
