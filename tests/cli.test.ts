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
  it('prints help and version with exit code 0', async () => {
    if (!(await builtCliExists())) return;
    const help = await runCli(['--help']);
    expect(help.code).toBe(0);
    expect(help.stdout).toMatch(/generate|parse|validate|qr/i);
    const generateHelp = await runCli(['generate', '--help']);
    expect(generateHelp.code).toBe(0);
    expect(generateHelp.stdout).toMatch(/--key/);
    const version = await runCli(['--version']);
    expect(version.code).toBe(0);
    expect(version.stdout.trim()).toBe('0.1.0');
  });

  it('generates, parses, validates and writes QR files when the build output exists', async () => {
    if (!(await builtCliExists())) return;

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
    const svgOut = join(dir, 'pix.svg');
    const svg = await runCli(['qr', BACEN_STATIC_PAYLOAD, '--out', svgOut]);
    expect(svg.code).toBe(0);
    expect(await readFile(svgOut, 'utf8')).toMatch(/<svg/i);

    const pngOut = join(dir, 'pix.png');
    const png = await runCli(['qr', BACEN_STATIC_PAYLOAD, '--out', pngOut]);
    expect(png.code).toBe(0);
    const pngBytes = await readFile(pngOut);
    expect(pngBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
      true,
    );
  });

  it('reassembles an unquoted payload that was split on spaces (Fulano de Tal)', async () => {
    if (!(await builtCliExists())) return;
    // Same argv a shell produces for: pixkit validate 000201...5913Fulano de Tal6008...
    const pieces = BACEN_STATIC_PAYLOAD.split(' ');
    expect(pieces.length).toBeGreaterThan(1);
    const valid = await runCli(['validate', ...pieces]);
    expect(valid.code).toBe(0);
    const parsed = await runCli(['parse', ...pieces]);
    expect(parsed.code).toBe(0);
    expect(JSON.parse(parsed.stdout)).toMatchObject({ merchantName: 'Fulano de Tal' });
  });

  it('exits with a non-zero code and a friendly message on errors', async () => {
    if (!(await builtCliExists())) return;

    const missing = await runCli(['generate']);
    expect(missing.code).not.toBe(0);
    expect(missing.stderr).toMatch(/required option|key/i);

    const badKey = await runCli([
      'generate',
      '--key',
      'not-a-key',
      '--name',
      'Loja',
      '--city',
      'Ribeirao Preto',
    ]);
    expect(badKey.code).not.toBe(0);
    expect(badKey.stderr).toMatch(/INVALID_KEY|key/i);

    const badAmount = await runCli([
      'generate',
      '--key',
      'email@ex.com',
      '--name',
      'Loja',
      '--city',
      'Ribeirao Preto',
      '--amount',
      '0',
    ]);
    expect(badAmount.code).not.toBe(0);
    expect(badAmount.stderr).toMatch(/INVALID_AMOUNT|positive/i);

    const invalidPayload = await runCli(['validate', 'not-a-payload']);
    expect(invalidPayload.code).not.toBe(0);
    expect((invalidPayload.stdout + invalidPayload.stderr).length).toBeGreaterThan(0);
  });
});
