# Visual replies and MCP apps

Agents can render self-contained HTML visuals (charts, diagrams, tables, image collages, mockups) and interactive MCP Apps inline in a thread on web, desktop, and mobile.

## Visual replies (HTML renders)

Ask an agent for a visual (e.g. "show this as a chart" or "make a collage of these screenshots"). The rendered page appears above the agent's reply, adapts to your light/dark theme, and runs sandboxed away from your T3 Code session.

- **Find in thread** searches the text saved when a visual is published. It jumps to the matching visual and outlines it. You cannot search visuals published before this version or on a server without the headless browser.
- **Local images**: Embedded when published so they stay intact even if the original files move or are deleted. Only threads with Full access can reference a local image by path; other threads embed it as a `data:` URI.
- **Preview browser**: Before publishing, agents verify their visual with T3 Code's bundled headless Chromium (~120 MB one-time download, shared with [remote browser tabs](./remote-access.md#browser-host-setup)).
- **Network restrictions**: Previews can load public CDN assets but block private/local-network IPs. If Clash/Mihomo fake-IP DNS causes CDN loads to fail, inline the resource, add the host to `fake-ip-filter`, or switch proxy DNS to `redir-host`.

## SmartUI

Turn on **SmartUI** beside the model picker to have your messages answered with visuals drawn between the paragraphs of the reply. It works in the web, desktop, and iOS apps. For example:

- **Explain something**: "How does a browser load a page?" draws a diagram.
- **Chart your numbers**: paste monthly figures and ask for the trend.
- **Build a dashboard**: paste your metrics, or point the agent at a file, and ask for a dashboard with headline numbers, trends, and breakdowns. It is a snapshot and does not update by itself.
- **Explore a formula**: "Let me play with the area under 1/x²" draws a graph with sliders and buttons that update it.
- **Plan a trip**: "Three days in Kyoto" lays out each day, with photos of places and links that open them in Google Maps.
- **Compare places or programs**: "Find me funded summer research programs" makes a list with a photo beside each one.
- **Take something apart**: "Break down the parts of a bicycle" draws it with labels. Tap a part to highlight it and its description.
- **Learn step by step**: "Walk me through how a min-heap works" makes steps you can page through. Ask for flashcards or a quiz to test yourself.
- **Choose what's next**: ask for options, such as "Offer me three exercises to pick from". Choosing one writes your answer in the message box. Nothing is sent until you send it.

- The switch stays on, in every thread on that device, until you turn it off. Commands such as `/compact` are sent unchanged.
- Formulas in the text of a reply are always [typeset](./appearance.md#math).
- Each figure has a button that shows its code.
- Photos come from Wikipedia and Wikimedia Commons. Tap one to see its author and license. Anything without a freely licensed photo there, such as most restaurants, is listed without one.
- Showing a photo tells Wikimedia which article was looked up, along with your network address.
- SmartUI figures run sandboxed and show no map tiles. A link opens only when you tap it.
- In the iOS app, the switch is hidden while the composer is resting and SmartUI is off. Tap the message box to show it.
- How good a figure looks, and how accurate its facts and drawings are, depends on the model you pick.

## MCP apps

MCP servers supporting the [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) standard render interactive UIs directly below their tool calls (supported on Codex and Claude Code 2.1.301+ on up-to-date T3 servers).

- **Safety**: T3 Code asks before an MCP app runs non-read-only server tools, posts messages to the thread, opens links (mobile), or saves files. Navigating away from its own page stops the app.
- **Session requirement**: Apps remain viewable after a turn ends, but interacting with them requires the thread's agent session to be running.
- **Full screen**: Expand an app full screen and press `Esc` (or the corner button) to return to the thread.
