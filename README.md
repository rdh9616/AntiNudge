# Antigravity Loop

A VSCode extension for Antigravity that auto-prompts the AI agent to continue working through a task list for a configurable number of iterations.

## How it works

1. You manually kick off the agent with a task list (e.g. "Start working tasks in PRD.md, record progress in progress.txt").
2. You run `Antigravity Loop: Start`.
3. The plugin watches the chat panel for the red stop button. When it disappears (agent idle), the plugin types the configured continue message and presses Enter.
4. Repeats until the configured number of iterations (default 50) is reached.

## Installation

1. Clone this repo into your workspace.
2. Run `npm install`.
3. Run `npm run compile`.
4. Press `F5` in VSCode/Antigravity to launch a development host with the extension loaded, or package with `vsce package` and install the `.vsix`.

### nut-js native binaries

The extension uses `@nut-tree-fork/nut-js` for desktop automation. On Windows it should install prebuilt binaries. If install fails, you may need:

- Python 3
- Visual Studio Build Tools
- Run `npm install` again after installing those.

## Configuration

Available under `antigravityLoop.*` in VSCode settings.

**Standard:**
- `iterations` (default `50`) — max continue messages to send.
- `taskFile` (default `"PRD.md"`) — filename referenced in the message.
- `progressFile` (default `"progress.txt"`) — filename for completions.
- `continueMessage` — message template; supports `{taskFile}` and `{progressFile}` placeholders.

**Advanced:**
- `pollIntervalMs`, `idleConfirmPolls`, `confirmRunningTimeoutMs`, `restartTimeoutMs`, `clickOffsetX`, `clickOffsetY`, `typingDelayMs`. See settings UI for details.

## Usage

1. In Antigravity, open your project containing `PRD.md`.
2. Manually prompt the agent: "Start working through the tasks in PRD.md, recording each completion in progress.txt".
3. Once the agent is working (red stop button visible in chat), run `Antigravity Loop: Start` from the command palette OR click the status bar item.
4. Walk away. The plugin will keep prompting "continue" until iterations are exhausted.
5. Stop at any time with `Antigravity Loop: Stop` or by clicking the status bar item.

**Important:** Keep the Antigravity window visible during the loop. The plugin uses screen-based detection and synthetic keystrokes — it cannot work against a minimized or covered window.

## Manual Smoke Test (development)

Use this checklist to verify the full plugin end-to-end:

1. Set `antigravityLoop.iterations` to `2` for a quick test.
2. Create a tiny `PRD.md` with two trivial tasks.
3. In Antigravity, manually prompt: "Start working tasks in PRD.md, record progress in progress.txt".
4. Wait for the agent to start (red stop button visible).
5. Run `Antigravity Loop: Start`.
6. Verify the status bar shows `$(eye) Antigravity 0/2` while the agent works.
7. When the agent stops, verify the plugin types the continue message and the agent restarts.
8. Verify counter increments to `1/2` after the first restart.
9. Verify the loop stops after the second iteration, status bar shows `$(check) Antigravity 2/2`, and a notification toast appears.
10. Run `Antigravity Loop: Stop` mid-run on a separate test to verify clean cancellation.

If detection misses fire (button not found despite agent working):
- Re-capture `assets/stop-button.png` from your current Antigravity install.
- Adjust `clickOffsetX` / `clickOffsetY` if typing lands in the wrong place.
- Increase `typingDelayMs` if Antigravity drops keystrokes.

## Troubleshooting

- **"Couldn't find Antigravity's stop button"** — the reference image doesn't match your Antigravity install. Re-capture `assets/stop-button.png`.
- **Plugin types but agent doesn't react** — chat input wasn't focused. Adjust `clickOffsetX` / `clickOffsetY` so the click lands inside the chat input box.
- **Multi-monitor setup** — v1 scans the primary monitor only. Move Antigravity to your primary display.
- **HiDPI scaling issues** — re-capture the reference image at your current display scale.

Open the `Antigravity Loop` Output channel for verbose state-transition logs.
