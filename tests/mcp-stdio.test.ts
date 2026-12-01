import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { describe, expect, it } from 'vitest';
import { BACEN_STATIC_PAYLOAD } from './fixtures.js';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const mcpJs = join(repoRoot, 'dist/mcp.js');

async function builtMcpExists(): Promise<boolean> {
  try {
    await access(mcpJs);
    return true;
  } catch {
    return false;
  }
}

function textOf(result: { content: unknown }): string {
  const content = result.content as { type: string; text?: string }[];
  return content.find((part) => part.type === 'text')?.text ?? '';
}

describe('MCP over a real StdioClientTransport', () => {
  it('lists and calls pix_generate, pix_parse, pix_validate and pix_qr', async () => {
    if (!(await builtMcpExists())) return;

    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [mcpJs],
    });
    const client = new Client({ name: 'pixkit-stdio-test', version: '0.0.0' });
    await client.connect(transport);
    try {
      const listed = await client.listTools();
      const names = listed.tools.map((tool) => tool.name).sort();
      expect(names).toEqual(['pix_generate', 'pix_parse', 'pix_qr', 'pix_validate']);

      const generated = await client.callTool({
        name: 'pix_generate',
        arguments: {
          key: '123e4567-e12b-12d1-a456-426655440000',
          merchantName: 'Fulano de Tal',
          merchantCity: 'BRASILIA',
        },
      });
      const generatedJson = JSON.parse(textOf(generated)) as { payload: string };
      expect(generatedJson.payload).toBe(BACEN_STATIC_PAYLOAD);

      const parsed = await client.callTool({
        name: 'pix_parse',
        arguments: { payload: generatedJson.payload },
      });
      expect(JSON.parse(textOf(parsed))).toMatchObject({
        kind: 'static',
        key: '123e4567-e12b-12d1-a456-426655440000',
        crcValid: true,
      });

      const validated = await client.callTool({
        name: 'pix_validate',
        arguments: { payload: generatedJson.payload },
      });
      expect(JSON.parse(textOf(validated))).toMatchObject({ valid: true });

      const qr = await client.callTool({
        name: 'pix_qr',
        arguments: { payload: generatedJson.payload, format: 'svg' },
      });
      const qrJson = JSON.parse(textOf(qr)) as { format: string; svg?: string };
      expect(qrJson.format).toBe('svg');
      expect(qrJson.svg).toMatch(/<svg/i);
    } finally {
      await client.close();
    }
  });
});
