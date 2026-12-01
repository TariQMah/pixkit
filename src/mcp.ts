#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { isPixkitError } from './errors.js';
import { generateStaticPix } from './generate.js';
import { parsePix } from './parse.js';
import { generateQr } from './qr.js';
import { validatePix } from './validate.js';

const GenerateInput = {
  key: z.string().describe('Pix key: CPF, CNPJ, e-mail, +55 phone, or EVP UUID'),
  merchantName: z.string().describe('Receiver name (max 25 after ASCII normalization)'),
  merchantCity: z.string().describe('Receiver city (max 15 after ASCII normalization)'),
  amount: z
    .union([z.number(), z.string()])
    .optional()
    .describe('Optional amount in BRL, e.g. 10.50'),
  txid: z
    .string()
    .optional()
    .describe('Optional transaction id, 1–25 alphanumeric. Defaults to "***"'),
  infoAdicional: z.string().optional().describe('Optional additional info (description)'),
};

function textResult(data: unknown, isError = false) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
    isError,
  };
}

function errorResult(error: unknown) {
  if (isPixkitError(error)) {
    return textResult({ error: error.code, message: error.message }, true);
  }
  const message = error instanceof Error ? error.message : String(error);
  return textResult({ error: 'UNEXPECTED', message }, true);
}

export function createPixkitMcpServer(): McpServer {
  const server = new McpServer(
    {
      name: 'pixkit',
      version: '0.1.0',
    },
    {
      instructions:
        'Local Pix BR Code toolkit. Generate, parse and validate static Pix Copia e Cola payloads and QR codes. This is not a PSP and does not move money.',
    },
  );

  server.registerTool(
    'pix_generate',
    {
      title: 'Generate static Pix payload',
      description:
        'Generate a static Pix Copia e Cola (BR Code / EMV) payload from a key, receiver name and city. Optional amount, txid and description. Local only — does not move money.',
      inputSchema: GenerateInput,
    },
    (args) => {
      try {
        const result = generateStaticPix({
          key: args.key,
          merchantName: args.merchantName,
          merchantCity: args.merchantCity,
          amount: args.amount,
          txid: args.txid,
          infoAdicional: args.infoAdicional,
        });
        return textResult(result);
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'pix_parse',
    {
      title: 'Parse Pix payload',
      description:
        'Parse a Pix Copia e Cola payload (static or dynamic) into fields. Dynamic payloads expose the location URL (field 25) as read-only.',
      inputSchema: {
        payload: z.string().describe('Pix Copia e Cola payload (whitespace is ignored)'),
      },
    },
    (args) => {
      try {
        return textResult(parsePix(args.payload));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'pix_validate',
    {
      title: 'Validate Pix payload',
      description:
        'Validate a Pix payload: CRC-16, required EMV fields, size limits and Pix key format (CPF, CNPJ, e-mail, +55 phone, EVP UUID).',
      inputSchema: {
        payload: z.string().describe('Pix Copia e Cola payload (whitespace is ignored)'),
      },
    },
    (args) => textResult(validatePix(args.payload)),
  );

  server.registerTool(
    'pix_qr',
    {
      title: 'Render Pix QR code',
      description:
        'Render a Pix payload as a QR code. Returns SVG markup by default, or a PNG as a base64 data URL when format is png. You can also pass generate fields instead of a payload.',
      inputSchema: {
        payload: z
          .string()
          .optional()
          .describe(
            'Existing Pix payload. If omitted, key, merchantName and merchantCity are required.',
          ),
        format: z.enum(['png', 'svg']).optional().describe('QR output format. Defaults to svg.'),
        key: z.string().optional(),
        merchantName: z.string().optional(),
        merchantCity: z.string().optional(),
        amount: z.union([z.number(), z.string()]).optional(),
        txid: z.string().optional(),
        infoAdicional: z.string().optional(),
      },
    },
    async (args) => {
      try {
        let payload = args.payload;
        if (!payload) {
          if (!args.key || !args.merchantName || !args.merchantCity) {
            return textResult(
              {
                error: 'INVALID_INPUT',
                message: 'Provide payload, or key + merchantName + merchantCity',
              },
              true,
            );
          }
          payload = generateStaticPix({
            key: args.key,
            merchantName: args.merchantName,
            merchantCity: args.merchantCity,
            amount: args.amount,
            txid: args.txid,
            infoAdicional: args.infoAdicional,
          }).payload;
        }
        const format = args.format ?? 'svg';
        const qr = await generateQr(payload, { format });
        if (format === 'svg') {
          return textResult({ payload, format, svg: qr.svg });
        }
        const base64 = qr.buffer?.toString('base64') ?? '';
        return textResult({
          payload,
          format,
          mimeType: 'image/png',
          dataUrl: `data:image/png;base64,${base64}`,
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  return server;
}

export async function startPixkitMcpServer(): Promise<void> {
  const server = createPixkitMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(entry).href;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  startPixkitMcpServer().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
