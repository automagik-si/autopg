<div align="center">
  <h1>autopg</h1>
  <p><strong>PostgreSQL 18 on your own machine, installed with one command and kept running</strong></p>

  <p>
    <a href="https://github.com/automagik-si/autopg/releases"><img src="https://img.shields.io/github/v/release/automagik-si/autopg?style=flat-square&color=00D9FF" alt="GitHub release"></a>
    <img src="https://img.shields.io/badge/PostgreSQL-18-blue?style=flat-square" alt="PostgreSQL">
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License"></a>
    <a href="https://discord.gg/xcW8c7fF3R"><img src="https://img.shields.io/discord/1095114867012292758?style=flat-square&color=00D9FF&label=discord" alt="Discord"></a>
  </p>
</div>

autopg is a real PostgreSQL server, not an emulation: native binaries, many connections at once, any PostgreSQL client. pm2 supervises it, and several apps on one machine can share it.

It was called `pgserve`. That name still appears in messages, and the settings in `~/.pgserve` are copied to `~/.autopg` on the first run. npm holds only the old `pgserve` package.

## Install

You need:

- Linux x64 (glibc), Linux arm64 or macOS arm64;
- [pm2](https://pm2.keymetrics.io/), which keeps the server running;
- the [GitHub CLI](https://cli.github.com/) 2.49 or newer, signed in, or [cosign](https://docs.sigstore.dev/cosign/system_config/installation/). The installer checks the download's signature with one of them and refuses to go on without.

```bash
curl -fsSL https://raw.githubusercontent.com/automagik-si/autopg/main/install.sh | bash
```

This puts `autopg` in `~/.local/bin` and runs `autopg install`, which starts the server on port 5432. For another version, set it for `bash`, not for `curl`:

```bash
curl -fsSL https://raw.githubusercontent.com/automagik-si/autopg/main/install.sh | AUTOPG_VERSION=v3.3.1 bash
```

To move to a newer release, run the installer again. `autopg update` does not download anything: it brings an existing installation in line with the binary you have.

## Connect

Create a database, then use it. autopg does not create one because somebody connects to it.

```bash
createdb -h "$XDG_RUNTIME_DIR/pgserve" -U postgres myapp
psql     -h "$XDG_RUNTIME_DIR/pgserve" -U postgres myapp
```

That is the Unix socket. Over TCP the server listens on localhost and asks for the superuser password. Set your own in `AUTOPG_PG_PASSWORD` before the first start, or see [`--password-file`](#run-it-without-pm2).

`autopg url` prints the address, `autopg port` the port.

For an app with its own database and role, run `autopg provision` in the app's folder: it names them after the name and version in `package.json`. `autopg create-app <slug>` does it by name. `autopg gc` lists the databases nobody has used for 30 days and drops them only with `--apply`.

## Commands

| Command | What it does |
|---|---|
| `autopg install` | Registers the server with pm2 and starts it. Safe to repeat |
| `autopg status [--json]` | Says whether it is ready. In scripts, read `ready` |
| `autopg restart` | Restarts it |
| `autopg uninstall` | Stops it and removes it from pm2. Your data stays. Scripts need `--yes` |
| `autopg doctor` | Checks the installation and names the remedy |
| `autopg config` | Reads and changes the settings |
| `autopg ui` | Opens the console |
| `autopg update` | Brings the installation in line with this version |
| `autopg provision`, `create-app`, `gc` | Databases for apps |
| `autopg verify`, `trust` | Checks a signed binary against the [list of trusted publishers](docs/trust-store.md) |

`autopg install` takes these options:

| Option | Default |
|---|---|
| `--port <n>` | `5432` |
| `--data <path>` | `~/.autopg/data` |
| `--socket-dir <path>` | `$XDG_RUNTIME_DIR/pgserve` |
| `--ui-port <n>`, `--ui-host <address>`, `--no-ui` | the console on `127.0.0.1:8433` |
| `--no-pm2` | do not register with pm2 |
| `--no-save` | do not run `pm2 save`, which stores your whole pm2 list |

To have it back after a reboot, set up pm2 itself with `pm2 startup`.

## Settings

Settings are in `~/.autopg/settings.json`. Environment variables win over the file, and the file over the defaults.

```bash
autopg config list                              # every setting, its value and where it comes from
autopg config set postgres.shared_buffers 256MB
autopg config set postgres._extra.log_lock_waits on
autopg restart
```

`postgres.*` holds the common PostgreSQL settings and `postgres._extra` any other. `supervision.*` holds pm2's limits, 4 GB of memory by default, and is read by `autopg install`. The [reference](docs/settings-schema.md) lists every key.

## Console

`autopg ui` opens a web console on the first free port from 8433. It asks for a login: any user name, and the admin password `autopg install` made. It has no TLS, so keep it on this machine. The settings screen works; the others are placeholders. To work on it, see [`console/AUTHORING.md`](console/AUTHORING.md).

## pgvector

```bash
autopg config set runtime.enablePgvector true
autopg uninstall --yes && autopg install
createdb -h "$XDG_RUNTIME_DIR/pgserve" -U postgres vectors
psql     -h "$XDG_RUNTIME_DIR/pgserve" -U postgres vectors -c 'CREATE EXTENSION vector'
```

pgvector is not in the release. On Linux the server downloads it at the next start; on macOS install it yourself.

## Run it without pm2

`autopg postmaster` runs the server in the foreground, for systemd, launchd or a container:

```bash
autopg postmaster --port 5432 --data /srv/autopg --socket-dir /run/autopg
```

| Option | What it does |
|---|---|
| `--log <level>` | `error`, `warn`, `info` (default) or `debug` |
| `--ram` | Keeps the data in `/dev/shm`. Linux only, and lost at a restart |
| `--pgvector` | Downloads pgvector if it is missing. Linux only |
| `--password-file <path>` | Reads the superuser password from a file only you can read. Clients then use SCRAM on 127.0.0.1, and there is no Unix socket |

A container image and a Helm chart are in [`deploy/`](deploy/README.md).

## Work on autopg

You need [Bun](https://bun.sh). See [CONTRIBUTING.md](CONTRIBUTING.md) and, for security reports, [SECURITY.md](SECURITY.md).

MIT License, Copyright (c) 2025 Namastex Labs
