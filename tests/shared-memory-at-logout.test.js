/**
 * What `_startPostgres` does with the answer of `losesSharedMemoryAtLogout`
 * (#173). The answer itself is tested in tests/lib/remove-ipc.test.js.
 *
 * `postgres` here is a script that writes down its arguments and exits, so
 * the real start path runs on any machine, whatever its logind settings.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PostgresManager } from '../src/postgres.js';

let dir;
let savedConfigDir;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'autopg-shm-'));
  savedConfigDir = process.env.AUTOPG_CONFIG_DIR;
  process.env.AUTOPG_CONFIG_DIR = dir;
});

afterAll(() => {
  if (savedConfigDir === undefined) delete process.env.AUTOPG_CONFIG_DIR;
  else process.env.AUTOPG_CONFIG_DIR = savedConfigDir;
  fs.rmSync(dir, { recursive: true, force: true });
});

/** The dynamic_shared_memory_type values postgres was started with, and the warnings. */
async function start({ losesSharedMemory, extra = {} }) {
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ postgres: { _extra: extra } }), { mode: 0o600 });
  const argsFile = path.join(dir, 'args');
  const postgres = path.join(dir, 'postgres');
  fs.writeFileSync(postgres, `#!/bin/sh\nprintf '%s\\n' "$@" > '${argsFile}'\nexit 1\n`, { mode: 0o755 });

  const warnings = [];
  const manager = new PostgresManager({
    port: 1,
    losesSharedMemoryAtLogout: () => losesSharedMemory,
    logger: { debug() {}, info() {}, error() {}, warn: (...args) => warnings.push(args.join(' ')) },
  });
  manager.binaries = { postgres, libDir: dir };
  manager.databaseDir = dir;

  let failure;
  try {
    await manager._startPostgres();
  } catch (err) {
    failure = err;
  }
  expect(failure?.message).toContain('exited with code 1');

  const types = fs
    .readFileSync(argsFile, 'utf8')
    .split('\n')
    .filter((arg) => arg.startsWith('dynamic_shared_memory_type='))
    .map((arg) => arg.split('=')[1]);
  return { types, warned: warnings.some((line) => line.includes('loginctl enable-linger')) };
}

describe.skipIf(process.platform === 'win32')('shared memory of the started postgres (#173)', () => {
  test('is kept in the data directory where logout removes it', async () => {
    expect(await start({ losesSharedMemory: true })).toEqual({ types: ['mmap'], warned: true });
  });

  test('stays at the PostgreSQL default where it is safe', async () => {
    expect(await start({ losesSharedMemory: false })).toEqual({ types: [], warned: false });
  });

  test("the operator's own value wins", async () => {
    const extra = { dynamic_shared_memory_type: 'sysv' };
    expect(await start({ losesSharedMemory: true, extra })).toEqual({ types: ['sysv'], warned: false });
  });
});
