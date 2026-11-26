# Running np-code in the background

Run np-code as a background user service on Linux, macOS, or Windows so your host stays reachable without keeping a terminal open.

## Manage the service

Install the `np-code` CLI first ([Command line](./install.md#command-line)), then run these commands on the host machine:

| Task                                    | Command                                                             |
| --------------------------------------- | ------------------------------------------------------------------- |
| Set up access from other devices        | `np-code up`                                                        |
| Check how other devices reach it        | `np-code status`                                                    |
| Install and start (or repair)           | `np-code service install`                                           |
| Check status and log path               | `np-code service status`                                            |
| Update to a newer release               | `np-code update`                                                    |
| Restart                                 | `np-code service restart`                                           |
| Stop and remove from startup            | `np-code service uninstall`                                         |
| Remove service, launcher, and downloads | `np-code uninstall` (keeps `~/.np-code/userdata` and `service.env`) |

- Pairing codes are never written to logs; run `np-code pair` or `np-code up` on the host to connect a device.
- `np-code update` asks before restarting (pass `--yes` in scripts). Pin a version with `np-code update 0.0.42`, switch tracks with `--channel nightly`, or downgrade with `--allow-downgrade`.

## Local network access

New services bind to localhost only. Run `np-code up --lan` (sets `NPCODE_LAN=true` in `service.env`) to listen on LAN and Tailscale addresses for direct desktop/mobile connections, or `np-code up --no-lan` to disable it. Anyone on that network can reach the port (gated by pairing). `NPCODE_HOST` overrides `NPCODE_LAN`.

## Configure the service environment

Add `KEY=VALUE` entries to `service.env` in your np-code home directory (`~/.np-code/service.env` by default). Values are literal (quote spaces or `#`; no shell expansion) and survive installs and updates.

```dotenv
NPCODE_PORT=3773
NPCODE_HOST=127.0.0.1
```

- `PATH`, `NPCODE_HOME`, `NP_BOOT_SERVICE_UNIT`, and `NP_SERVICE_LAUNCHER_CONTEXT` cannot be overridden here.
- Run `np-code service restart` after editing (and `chmod 600 ~/.np-code/service.env` if it holds secrets).

## Platform support

- **Linux**: Requires systemd user services with lingering enabled so np-code starts at boot and survives logout.
- **macOS**: Starts at login, stops at logout. Keep the Mac logged in and awake for unattended access. If agents can't read Desktop/Documents/Downloads, grant Full Disk Access to the `np-code` path in `~/Library/LaunchAgents/com.mingnatthakitt.npcode.service.plist`.
- **Windows**: Runs windowless via Task Scheduler (`npcode-<domain>-<user>`) while signed in and auto-restarts on exit. Lock the screen instead of signing out for unattended access.

> Note: Signing out of np-code Connect does not stop or uninstall the background service.

## Keep the server responsive under memory pressure (Linux)

On Linux, agents run at lower priority than the server, but heavy memory use can still trigger the OOM killer. Run as your normal user:

```sh
np-code service protect
```

It previews system changes, asks for confirmation and `sudo`, and optionally protects Tailscale and SSH too. Run `np-code service restart` for OOM-killer protection to take effect, or `np-code service protect --undo` to remove it.

## Troubleshooting

Run `np-code service status` on the host to see the log path and health checks:

| Status                                 | Fix                                                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `linger-disabled`                      | Run `sudo loginctl enable-linger "$(id -un)"` (or `ssh -t your-server '...'`), then retry setup as your normal user. Never run np-code as root. |
| `linger-unavailable`                   | Check `loginctl show-user "$(id -un)" --property=Linger` and verify `systemd-logind`.                                                           |
| `user-manager-unavailable`             | Run `systemctl --user status` in a login session to verify systemd user support.                                                                |
| `service-disabled` / `service-stopped` | Check the log and `systemctl --user status npcode.service`, then run `np-code service install`.                                                 |
| `restart-pending`                      | Run `np-code service restart` to switch to the newly installed version.                                                                         |

For np-code Connect issues, see [np-code Connect troubleshooting](./np-connect-troubleshooting.md).

## Reclaim database space

np-code automatically prunes old internal history while keeping conversations. Older databases that still hold freed space show a **Reclaim** button in **Settings → Maintenance** when at least 1 GiB is reclaimable (pauses the server/agents during repair).

For manually started servers (or CLI use), stop any hand-started server or desktop app and run:

```sh
np-code doctor          # Interactive repair (auto-stops/restarts a background service)
np-code doctor --dry-run
np-code doctor --fix    # Non-interactive recommended repairs
```

- Needs free disk space of ~2× active data size (in `TMPDIR`/`/var/tmp` and beside the database). Large databases can take over an hour.
- `np-code doctor` optionally offers to remove the legacy pre-0.1.0 `state.sqlite` backup only when all active projects and threads exist in the current database (`--fix` never deletes it automatically).
