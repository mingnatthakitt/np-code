# CLI reference (`np-code`)

The `np-code` command runs and manages np-code servers, background services, remote access, threads, workflows, and diagnostics. Run `np-code --help` or `np-code <command> --help` for full flags.

See [Install np-code](./install.md#command-line) for installation.

## Running and connecting

| Command                            | Description                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `np-code [path]` / `np-code start` | Start a foreground server and open the web app (optionally in a project directory).                                                   |
| `np-code serve`                    | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                          |
| `np-code app [path]`               | Open a directory as a project/thread in the running desktop app.                                                                      |
| `np-code up`                       | Interactive setup for remote access (np-code Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `np-code connect`                  | Manage np-code Connect (`np-code connect`, `status`, `login`, `logout`, `link`, `unlink`).                                            |
| `np-code status`                   | Show how other devices can reach this host (`--json`).                                                                                |
| `np-code pair`                     | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                         |

## Background service and updates

| Command                                 | Description                                                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `np-code service`                       | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `np-code update [version]`              | Update `np-code` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                               |
| `np-code install` / `np-code uninstall` | Install or remove the `np-code` launcher and background service (keeps `~/.np-code/userdata`).                                                      |

## Threads, projects, and workflows

| Command            | Description                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `np-code thread`   | Script threads on the host (`start`, `send`, `show`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-np-code-thread). |
| `np-code project`  | Manage projects on the host (e.g. `np-code project add <path> --track <folder>`).                                                                                                                                  |
| `np-code workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                             |

## Environments, auth, themes, and policy

| Command               | Description                                                                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `np-code environment` | Link or manage peer environments (`np-code environment link <addr> --pairing-code <code> --access <mode>`, `--from <file>`).                                |
| `np-code auth`        | Manage pairing codes, sessions, and np-code Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`). |
| `np-code theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                         |
| `np-code policy`      | Validate, inspect, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`).                   |

## Diagnostics and maintenance

| Command                 | Description                                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `np-code doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`).                                       |
| `np-code browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `np-code trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `np-code triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the np-code triage playbook.               |
| `np-code feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
