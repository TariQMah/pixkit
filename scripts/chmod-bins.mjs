import { chmodSync } from 'node:fs';

for (const file of ['dist/cli.js', 'dist/mcp.js']) {
  chmodSync(file, 0o755);
}
