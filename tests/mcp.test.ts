import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { createPixkitMcpServer } from '../src/mcp.js';
import { BACEN_STATIC_PAYLOAD } from './fixtures.js';

async function connectedClient() {
  const server = createPixkitMcpServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'pixkit-test', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return { client, server };
}

describe('MCP server', () => {
  it('lists pix_generate, pix_parse, pix_validate and pix_qr', async () => {
    const { client, server } = await connectedClient();
    const listed = await client.listTools();
    const names = listed.tools.map((tool) => tool.name).sort();
    expect(names).toEqual(['pix_generate', 'pix_parse', 'pix_qr', 'pix_validate']);
    await client.close();
    await server.close();
  });

  it('generates and validates a payload through the tools', async () => {
    const { client, server } = await connectedClient();
    const generated = await client.callTool({
      name: 'pix_generate',
      arguments: {
        key: '123e4567-e12b-12d1-a456-426655440000',
        merchantName: 'Fulano de Tal',
        merchantCity: 'BRASILIA',
      },
    });
    const generateText = (generated.content as { type: string; text: string }[])[0]?.text;
    const parsedGenerate = JSON.parse(generateText ?? '{}') as { payload: string };
    expect(parsedGenerate.payload).toBe(BACEN_STATIC_PAYLOAD);

    const validated = await client.callTool({
      name: 'pix_validate',
      arguments: { payload: parsedGenerate.payload },
    });
    const validateText = (validated.content as { type: string; text: string }[])[0]?.text;
    expect(JSON.parse(validateText ?? '{}')).toMatchObject({ valid: true });

    await client.close();
    await server.close();
  });
});
