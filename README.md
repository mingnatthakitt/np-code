<p align="center">
  <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="np-code logo" />
</p>

<h1 align="center">np-code</h1>

<p align="center">A control plane for coding agents.</p>

> [!IMPORTANT]
> **np-code is an unofficial fork based on the [T3 Code](https://github.com/pingdotgg/t3code) source code. It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.** Do not report np-code problems to the T3 Code project.

np-code runs the coding agents on your machine and gives them one fast interface. Start a thread at your desk, then approve the next step from your phone.

It works with Claude Code, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, and any [ACP](./docs/user/providers-acp.md) agent. If an agent is set up on your computer, np-code can control it.

## What you get

- **Your subscriptions.** np-code does not resell tokens. It drives the agents you are already signed in to.
- **Every agent in one place.** Change models in the middle of a thread. Let Claude hand a task to Codex.
- **Desktop, web, and phone.** One server, and every client shows the same threads.
- **Remote ready.** Run agents on any machine. Connect over your local network or Tailscale.
- **Git built in.** Each thread can work in its own worktree. Review the diff, then commit, push, and open a pull request with one button.
- **Visual replies.** Turn on **OpenUI** in the web or desktop composer to get answers as [cards, tables, and charts](./docs/user/html-renders.md).
- **Custom Orchestration.** Choose once which model handles which kind of work, with [fallbacks](./docs/user/subagents.md#custom-orchestration). Not offered in the native mobile app.

## What differs from T3 Code

- np-code has its own name, icons, app identifiers, and `~/.np-code` data directory. It does not read data from a T3 Code install.
- It does not use T3 Tools' hosted services. There is no hosted web app, sign-in, relay (np-code Connect), push notifications, or Live Activities unless you host that infrastructure yourself.
- Product telemetry is off unless you point it at your own endpoint. See [usage data](./docs/user/telemetry.md).
- Internal names are still T3 Code's, to keep upstream updates simple: the `t3` command, `T3CODE_*` settings, and the wording agents read. An agent may call the app "T3 Code".

## Run from source

np-code publishes no installers, packages, or store apps yet. Build it from this repository with [Vite+](https://viteplus.dev/guide/):

```bash
git clone -b np-code https://github.com/mingnatthakitt/np-code
```

```bash
cd np-code && vp i && vp run build:desktop
```

```bash
vp run start:desktop
```

To run only the server and open the web app in your browser, replace the last command with `node apps/server/dist/bin.mjs`.

### Windows

np-code has not been built or tested on Windows. To try it, clone with long paths enabled, then run the same build commands:

```powershell
git clone -c core.longpaths=true -b np-code https://github.com/mingnatthakitt/np-code
```

Building a Windows installer also needs the [Windows installer prerequisites](./docs/operations/00_development.md#windows-installer-prerequisites).

### Sign in to an agent

np-code needs one agent that is installed and signed in. For example, install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`.

[Provider setup](./docs/user/install.md#providers) has the steps for each agent.

### Use your phone

On the same Wi‑Fi, turn on **Settings → Sharing & access → Network access** in the desktop app, create a pairing link, and open it in your phone's browser. Away from home, use [Tailscale](./docs/user/remote-access.md#tailscale-https). To use the native phone app, [build it from this repository](./apps/mobile/README.md).

## Documentation

Most of these pages still say T3 Code. Ignore their download and install commands, which install T3 Code, not np-code.

- [Install and first run](./docs/user/install.md)
- [Remote access from a phone or another machine](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)
- [FAQ](./docs/user/faq.md)

[All docs](./docs/README.md) has the full list.

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before you report a bug or open a pull request. To work on the code, follow the [development runbook](./docs/operations/00_development.md#first-checkout). The [architecture overview](./docs/internals/01_architecture.md) explains how it works.

## License

The source code is licensed under the [MIT License](./LICENSE), including the original copyright notice of T3 Tools Inc.

**T3 Code**, **T3 Connect**, and **T3 Tools** are marks of T3 Tools, Inc., used here only to say where this code came from. See [TRADEMARK.md](./TRADEMARK.md).
