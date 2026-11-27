/**
 * Prints the tool definitions of this MCP server as JSON to stdout:
 * [{ name, description, inputSchema }], in registration order.
 *
 * The definitions come from a real tools/list against createServer() over an in-memory
 * transport, so inputSchema is exactly the JSON Schema that clients receive (the SDK converts
 * the zod schemas itself). The PHP bridge keeps a copy of this output as a test fixture
 * (Tests/Fixtures/client-tools.json) to check that its Editor access tools stay in line.
 *
 * Usage: npm run --silent export-tools > client-tools.json
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from './server.js';

async function main(): Promise<void> {
  const server = createServer();
  const client = new Client({ name: 'export-tools', version: '0.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  const tools: Array<{ name: string; description?: string; inputSchema: unknown }> = [];
  let cursor: string | undefined;
  do {
    const page = await client.listTools(cursor ? { cursor } : {});
    for (const tool of page.tools) {
      tools.push({ name: tool.name, description: tool.description, inputSchema: tool.inputSchema });
    }
    cursor = page.nextCursor;
  } while (cursor);

  await client.close();
  await server.close();
  process.stdout.write(JSON.stringify(tools, null, 2) + '\n');
}

main().catch((error: Error) => {
  process.stderr.write(`export-tools failed: ${error.message}\n`);
  process.exit(1);
});
