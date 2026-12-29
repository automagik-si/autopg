# autopg

PostgreSQL 18 as one signed binary, supervised by pm2. Formerly `pgserve`; the old name is still in messages, paths and environment variables, and must keep working.

## Before a pull request

```bash
bun install
bun run lint
bun run deadcode
bun run console:build        # tests/console needs its output
bun test --timeout 30000
```

Tests that start a real server need the PostgreSQL build: they take it from `AUTOPG_TEST_PG_CACHE` or `~/.autopg/bin/<platform>`, and are skipped without one outside CI.

## Where things are

- `bin/autopg-cli.js` is the entry point of the released binary, `bin/autopg-wrapper.cjs` the one for a checkout. A new command goes into both.
- `src/postgres.js` starts PostgreSQL. `src/cli-install.cjs` holds install, uninstall, status and the console's login. `src/commands/` holds the other commands.
- `src/settings-schema.cjs` is the source of the settings; `docs/settings-schema.md` describes them.
- `console/src/` is the console; `console/dist/` is built.

## Rules

- Pull requests go to `main`. `install.sh` is read from there by every new installation, so a change to it is live at the merge.
- A merge does not release. A release is the `release.yml` workflow started by hand with `patch`, `minor` or `major`; it signs the archives and puts them on GitHub. Nothing goes to npm.
- Signatures name the organisation the workflow ran in. Do not change `REPO` or `IDENTITY_REGEXP` in `install.sh` without a release signed under the new name.
- Tests never touch the real `~/.autopg` or `~/.pm2`: set `AUTOPG_CONFIG_DIR` and `PM2_HOME`.
