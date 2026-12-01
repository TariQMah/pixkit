import { execFile } from 'node:child_process';
import { access } from 'node:fs/promises';
import { mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { BACEN_STATIC_PAYLOAD } from './fixtures.js';

const execFileAsync = promisify(execFile);
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const cliJs = join(repoRoot, 'dist/cli.js');

async function builtCliExists(): Promise<boolean> {
  try {
    await access(cliJs);
    return true;
  } catch {
    return false;
  }
}

async function runCli(args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [cliJs, ...args], {
      cwd: repoRoot,
    });
    return { stdout, stderr, code: 0 };
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; code?: number };
    return { stdout: err.stdout ?? '', stderr: err.stderr ?? '', code: err.code ?? 1 };
  }
}

describe('CLI (node dist/cli.js)', () => {
  it('generates, parses, validates and writes a QR when the build output exists', async () => {
    if (!(await builtCliExists())) {
      // Unit tests run before `npm run build`. The post-build smoke is documented
      // in scripts/smoke.sh and run manually as `node dist/cli.js`.
      return;
    }

    const generated = await runCli([
      'generate',
      '--key',
      '123e4567-e12b-12d1-a456-426655440000',
      '--name',
      'Fulano de Tal',
      '--city',
      'BRASILIA',
    ]);
    expect(generated.code).toBe(0);
    expect(generated.stdout.trim()).toBe(BACEN_STATIC_PAYLOAD);

    const json = await runCli([
      'generate',
      '--key',
      '123e4567-e12b-12d1-a456-426655440000',
      '--name',
      'Fulano de Tal',
      '--city',
      'BRASILIA',
      '--json',
    ]);
    expect(JSON.parse(json.stdout)).toMatchObject({ payload: BACEN_STATIC_PAYLOAD });

    const parsed = await runCli(['parse', BACEN_STATIC_PAYLOAD]);
    expect(parsed.code).toBe(0);
    expect(JSON.parse(parsed.stdout)).toMatchObject({ kind: 'static' });

    const valid = await runCli(['validate', BACEN_STATIC_PAYLOAD]);
    expect(valid.code).toBe(0);

    const dir = join(tmpdir(), 'pixkit-cli-test');
    await mkdir(dir, { recursive: true });
    const out = join(dir, 'pix.svg');
    const qr = await runCli(['qr', BACEN_STATIC_PAYLOAD, '--out', out]);
    expect(qr.code).toBe(0);
    expect(await readFile(out, 'utf8')).toMatch(/<svg/i);
  });
});
