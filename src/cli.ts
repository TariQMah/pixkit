#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Command, Option } from 'commander';
import { isPixkitError } from './errors.js';
import { generateStaticPix } from './generate.js';
import { parsePix } from './parse.js';
import { generateQr, inferQrFormat } from './qr.js';
import { validatePix } from './validate.js';

const program = new Command();

program
  .name('pixkit')
  .description(
    'Generate, parse and validate Brazilian Pix BR Code (EMV) payloads. Not a PSP — does not move money.',
  )
  .version('0.1.0');

function fail(error: unknown): never {
  const message = isPixkitError(error)
    ? `${error.code}: ${error.message}`
    : error instanceof Error
      ? error.message
      : String(error);
  console.error(message);
  process.exitCode = 1;
  process.exit(1);
}

function printOutput(value: unknown, asJson: boolean): void {
  if (asJson) {
    process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
    return;
  }
  if (typeof value === 'string') {
    process.stdout.write(`${value}\n`);
    return;
  }
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

const generateFlags = (cmd: Command): Command =>
  cmd
    .requiredOption('-k, --key <key>', 'Pix key (CPF, CNPJ, e-mail, +55 phone, or EVP UUID)')
    .requiredOption(
      '-n, --name <name>',
      'Receiver name (Merchant Name, max 25 after ASCII normalization)',
    )
    .requiredOption(
      '-c, --city <city>',
      'Receiver city (Merchant City, max 15 after ASCII normalization)',
    )
    .option('-a, --amount <amount>', 'Transaction amount in BRL (e.g. 10.50)')
    .option('-t, --txid <txid>', 'Transaction id (1–25 alphanumeric). Defaults to "***"')
    .option('-d, --description <text>', 'Additional info (infoAdicional, field 26-02)');

const generateCmd = program
  .command('generate')
  .description('Generate a static Pix Copia e Cola (BR Code) payload');

generateFlags(generateCmd)
  .option('--json', 'Print a JSON object instead of the raw payload', false)
  .action((opts: Record<string, string | boolean>) => {
    try {
      const result = generateStaticPix({
        key: String(opts.key),
        merchantName: String(opts.name),
        merchantCity: String(opts.city),
        amount: opts.amount === undefined ? undefined : String(opts.amount),
        txid: opts.txid === undefined ? undefined : String(opts.txid),
        infoAdicional: opts.description === undefined ? undefined : String(opts.description),
      });
      if (opts.json) {
        printOutput(result, true);
      } else {
        if (result.warnings.length) {
          for (const warning of result.warnings) {
            console.error(`warning: ${warning}`);
          }
        }
        printOutput(result.payload, false);
      }
    } catch (error) {
      fail(error);
    }
  });

program
  .command('parse')
  .description('Parse a Pix Copia e Cola payload into fields')
  .argument('<payload...>', 'Pix payload (quote it, or paste it; pieces are joined with spaces)')
  .option('--json', 'Print JSON (default)', true)
  .action((parts: string[], opts: { json?: boolean }) => {
    try {
      printOutput(parsePix(parts.join(' ')), opts.json !== false);
    } catch (error) {
      fail(error);
    }
  });

program
  .command('validate')
  .description('Validate a Pix payload (CRC, required fields, sizes, key format)')
  .argument('<payload...>', 'Pix payload (quote it, or paste it; pieces are joined with spaces)')
  .option('--json', 'Print a JSON report', false)
  .action((parts: string[], opts: { json?: boolean }) => {
    const result = validatePix(parts.join(' '));
    if (opts.json) {
      printOutput(result, true);
    } else if (result.valid) {
      const kind = result.parsed?.kind ?? 'unknown';
      printOutput(`valid (${kind})`, false);
    } else {
      for (const issue of result.issues) {
        console.error(
          `${issue.severity}: ${issue.code}${issue.field ? ` [${issue.field}]` : ''}: ${issue.message}`,
        );
      }
    }
    process.exitCode = result.valid ? 0 : 1;
    if (!result.valid) process.exit(1);
  });

const qrCmd = program
  .command('qr')
  .description('Render a QR code (PNG or SVG) from a payload, or from generate flags');

qrCmd
  .argument(
    '[payload...]',
    'Existing Pix payload. Omit and pass --key/--name/--city to generate one. Pieces are joined with spaces.',
  )
  .addOption(new Option('-o, --out <file>', 'Output path (.png or .svg)').makeOptionMandatory())
  .option('-k, --key <key>', 'Pix key (when generating)')
  .option('-n, --name <name>', 'Receiver name (when generating)')
  .option('-c, --city <city>', 'Receiver city (when generating)')
  .option('-a, --amount <amount>', 'Transaction amount in BRL')
  .option('-t, --txid <txid>', 'Transaction id')
  .option('-d, --description <text>', 'Additional info')
  .option('--json', 'Print a JSON result', false)
  .action(
    async (
      payloadParts: string[] | undefined,
      opts: {
        out: string;
        key?: string;
        name?: string;
        city?: string;
        amount?: string;
        txid?: string;
        description?: string;
        json?: boolean;
      },
    ) => {
      try {
        let payload = payloadParts && payloadParts.length > 0 ? payloadParts.join(' ') : undefined;
        if (!payload) {
          if (!opts.key || !opts.name || !opts.city) {
            throw new Error(
              'Provide a payload argument or --key, --name and --city to generate one',
            );
          }
          payload = generateStaticPix({
            key: opts.key,
            merchantName: opts.name,
            merchantCity: opts.city,
            amount: opts.amount,
            txid: opts.txid,
            infoAdicional: opts.description,
          }).payload;
        }
        const outPath = resolve(opts.out);
        const format = inferQrFormat(outPath);
        const qr = await generateQr(payload, { format });
        if (format === 'svg') {
          await writeFile(outPath, qr.svg ?? '', 'utf8');
        } else {
          await writeFile(outPath, qr.buffer ?? Buffer.alloc(0));
        }
        const result = { payload, format, out: outPath };
        if (opts.json) printOutput(result, true);
        else printOutput(outPath, false);
      } catch (error) {
        fail(error);
      }
    },
  );

program.parseAsync(process.argv).catch(fail);
