/**
 * Does systemd-logind delete this user's shared memory at logout?
 *
 * logind's default `RemoveIPC=yes` removes a regular user's POSIX shared
 * memory (/dev/shm) when the last session closes. A postmaster that keeps
 * running then fails every query that needs a dynamic segment, while
 * `SELECT 1` still answers (#173). System users and users with linger on
 * are not affected.
 * https://www.postgresql.org/docs/18/kernel-resources.html#SYSTEMD-REMOVEIPC
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// systemd's default highest system uid (SYS_UID_MAX); logind skips those.
const SYSTEM_UID_MAX = 999;

// Lowest to highest precedence; drop-ins are read after the main files.
const LOGIND_FILES = ['usr/lib/systemd/logind.conf', 'run/systemd/logind.conf', 'etc/systemd/logind.conf'];
const LOGIND_DROPINS = ['usr/lib/systemd/logind.conf.d', 'run/systemd/logind.conf.d', 'etc/systemd/logind.conf.d'];

function removeIpcSetting(root) {
  const files = LOGIND_FILES.map((file) => path.join(root, file)).filter((file) => fs.existsSync(file)).slice(-1);
  // Drop-ins apply in file-name order whatever directory holds them; the
  // same name in a higher-precedence directory replaces the lower one.
  const dropins = new Map();
  for (const dir of LOGIND_DROPINS) {
    let names = [];
    try {
      names = fs.readdirSync(path.join(root, dir));
    } catch { /* no such directory */ }
    for (const name of names) if (name.endsWith('.conf')) dropins.set(name, path.join(root, dir, name));
  }
  files.push(...[...dropins.keys()].sort().map((name) => dropins.get(name)));

  let value = 'yes';
  for (const file of files) {
    let text = '';
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch { /* unreadable: keep what we have */ }
    for (const match of text.matchAll(/^\s*RemoveIPC\s*=\s*(\S*)/gm)) value = match[1] || 'yes';
  }
  return !/^(no|n|false|f|0|off)$/i.test(value);
}

/**
 * @param {{ platform?: string, uid?: number, username?: string, root?: string }} [host] injectable for tests
 * @returns {boolean}
 */
export function losesSharedMemoryAtLogout({
  platform = process.platform,
  uid = process.getuid?.() ?? 0,
  username,
  root = '/',
} = {}) {
  if (platform !== 'linux' || uid <= SYSTEM_UID_MAX) return false;
  // No logind (containers, other init systems): nothing removes anything.
  if (!fs.existsSync(path.join(root, 'run/systemd/system'))) return false;
  let user = username;
  if (user === undefined) {
    try {
      user = os.userInfo().username;
    } catch {
      user = null;
    }
  }
  if (user && fs.existsSync(path.join(root, 'var/lib/systemd/linger', user))) return false;
  return removeIpcSetting(root);
}
