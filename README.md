<p align="center">
  <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="np-code logo" />
</p>

<h1 align="center">np-code</h1>

<p align="center">A control plane for coding agents.</p>

> [!IMPORTANT]
> **np-code is an unofficial fork based on the [T3 Code](https://github.com/pingdotgg/t3code) source code. It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.** Do not report np-code problems to the T3 Code project.

np-code runs the coding agents on your machine and gives them one fast interface. Start a thread at your desk, then approve the next step from your phone.

It works with Claude Code, Codex, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, GitHub Copilot, and any [ACP](./docs/user/providers-acp.md) agent. If an agent is set up on your computer, T3 Code can control it.

## What you get

- **Your subscriptions.** np-code does not resell tokens. It drives the agents you are already signed in to.
- **Every agent in one place.** Change models in the middle of a thread. Let Claude hand a task to Codex.
- **Desktop, web, and phone.** One server, and every client shows the same threads.
- **Remote ready.** Run agents on any machine. Connect over your local network or Tailscale.
- **Git built in.** Each thread can work in its own worktree. Review the diff, then commit, push, and open a pull request with one button.

## How np-code differs from T3 Code

np-code is T3 Code with a few added features, its own identity, and no T3 hosted services.

<img src="./.github/readme/compare.png" alt="Comparison of the earlier OpenUI visuals with np-code SmartUI, and a table showing how SmartUI differs from T3 Code and OpenUI: SmartUI sits between the paragraphs, draws diagrams, charts, dashboards, photo lists, trip plans, and tappable drawings, and loads photos from Wikipedia" />

<sub>The two sample replies answer different questions. The paper in the OpenUI sample is made up.</sub>

### SmartUI: answers you can look at

Turn on **SmartUI** beside the model picker, and your messages are answered with diagrams, charts, dashboards, photo lists, trip plans, and labelled drawings you can tap, drawn between the paragraphs. Photos come from Wikipedia and Wikimedia Commons. A reply can also walk you through steps, quiz you, or offer option cards to pick from. It works with the agent you already use. Read about [SmartUI](./docs/user/html-renders.md#smartui).

SmartUI is inspired by OpenAI's intelligent UI in ChatGPT and by [OpenUI](https://github.com/thesysdev/openui) from Thesys. It replaces the OpenUI visuals np-code had before. np-code is not affiliated with OpenAI or Thesys.

<img src="./.github/readme/figures.png" alt="A thread in np-code explaining a paper with a connected diagram inside the reply, with the SmartUI toggle turned on" />

SmartUI works in the web, desktop, and iOS apps. The Android app has the same code but has not been tried.

<img src="./.github/readme/kmeans-knn.webp" alt="Two apps explaining k-means vs. KNN side by side: on the left a popular AI chat app draws one clustering picture, on the right SmartUI draws the steps of both algorithms" />

<sub>A popular AI chat app (left) and np-code with SmartUI (right), on k-means clustering vs. KNN classification.</sub>

### Custom Orchestration: the right model for each job

Choose an orchestrator model, give each kind of work its own model, and define review commands where several models check the same work. Each entry takes up to three fallbacks, used when a model is unavailable, at its usage limit, or keeps failing. Read about [Custom Orchestration](./docs/user/subagents.md#custom-orchestration).

<img src="./.github/readme/orchestration.png" alt="np-code's Orchestration settings with an orchestrator model, a Summaries task kind, and a review command" />

The native mobile app doesn't offer Custom Orchestration.

### Side by side

|                                                    | T3 Code              | np-code                          |
| -------------------------------------------------- | -------------------- | -------------------------------- |
| SmartUI figures drawn inside replies               | No                   | Yes                              |
| Custom Orchestration                               | No                   | Yes                              |
| Antigravity listed on the Limits page              | No                   | Yes, by name only                |
| Installers and store apps                          | Yes                  | None, build from source          |
| Hosted web app, sign-in, relay, push notifications | Yes                  | None, unless you host them       |
| Product telemetry                                  | Built-in destination | Off unless you set a destination |
| Data directory                                     | `~/.t3`              | `~/.np-code`                     |

np-code does not read data from a T3 Code install. Internal names are still T3 Code's, to keep upstream updates simple: the `t3` command, `T3CODE_*` settings, and the wording agents read. An agent may call the app "T3 Code".

If you haven't added the Extras bucket, run `scoop bucket add extras` before installing with Scoop.

### Command line

np-code publishes no installers, packages, or store apps yet. Build it from this repository with [Vite+](https://viteplus.dev/guide/):

```bash
git clone https://github.com/mingnatthakitt/np-code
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
git clone -c core.longpaths=true https://github.com/mingnatthakitt/np-code
```

Building a Windows installer also needs the [Windows installer prerequisites](./docs/operations/00_development.md#windows-installer-prerequisites).

### Sign in to an agent

np-code needs one agent that is installed and signed in. For example, install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`.

[Provider setup](./docs/user/install.md#providers) has the steps for each agent.

### Use your phone

On the same Wi‑Fi, turn on **Settings → Sharing & access → Network access** in the desktop app, create a pairing link, and open it in your phone's browser. The [iPhone guide](./docs/user/iphone.md) covers the Home Screen icon and using np-code away from home. To use the native phone app, [build it from this repository](./apps/mobile/README.md).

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
