import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { losesSharedMemoryAtLogout } from '../../src/lib/remove-ipc.js';

let root;
const put = (file, text = '') => {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
};
const atRisk = (host = {}) =>
  losesSharedMemoryAtLogout({ platform: 'linux', uid: 1001, username: 'dev', root, ...host });

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'autopg-ipc-'));
  fs.mkdirSync(path.join(root, 'run/systemd/system'), { recursive: true });
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('losesSharedMemoryAtLogout (#173)', () => {
  test("a regular user without linger loses it: RemoveIPC's default is yes", () => {
    expect(atRisk()).toBe(true);
    put('etc/systemd/logind.conf', '[Login]\n#RemoveIPC=no\n');
    expect(atRisk()).toBe(true);
  });

  test('linger, a system user, another platform or no systemd: nothing is lost', () => {
    expect(atRisk({ uid: 999 })).toBe(false);
    expect(atRisk({ uid: 0 })).toBe(false);
    expect(atRisk({ platform: 'darwin' })).toBe(false);
    expect(atRisk({ root: path.join(root, 'no-systemd') })).toBe(false);
    put('var/lib/systemd/linger/dev');
    expect(atRisk()).toBe(false);
    expect(atRisk({ username: 'someone-else' })).toBe(true);
  });

  test('RemoveIPC=no counts, and a drop-in overrides the main file', () => {
    put('etc/systemd/logind.conf', '[Login]\nRemoveIPC=no\n');
    expect(atRisk()).toBe(false);
    put('usr/lib/systemd/logind.conf.d/50-vendor.conf', '[Login]\nRemoveIPC=yes\n');
    expect(atRisk()).toBe(true);
    put('etc/systemd/logind.conf.d/50-vendor.conf', '[Login]\nRemoveIPC=off\n');
    expect(atRisk()).toBe(false);
  });
});
