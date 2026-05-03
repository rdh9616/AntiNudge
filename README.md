# AntiNudge

A VSCode extension for [Google Antigravity](https://antigravity.google) that auto-prompts the AI agent to continue working through a task list — so you don't have to keep nudging it. Configurable iteration count, calibrated pixel-color detection, and an optional auto-focus mode for hands-off multitasking.

## How it works

1. You manually kick off the agent with a task list (e.g. *"Start working tasks in PRD.md, record progress in progress.txt"*).
2. You run **`AntiNudge: Start`**.
3. The plugin watches a single calibrated pixel in Antigravity's chat panel. When the red stop button is gone (agent idle), it clicks the chat input, types the configured continue message, and presses Enter.
4. Repeats until the configured number of iterations (default 50) is reached.

## Installation

```bash
git clone https://github.com/rdh9616/AntiNudge.git
cd AntiNudge
npm install
npx vsce package --allow-missing-repository
```

Then in Antigravity: Extensions panel → `…` menu → **Install from VSIX...** → pick the generated `.vsix` → reload window.

### nut-js native binaries

AntiNudge uses `@nut-tree-fork/nut-js` and `@nut-tree-fork/libnut` for desktop automation. On Windows the prebuilt binaries install automatically. If install fails, you may need Python 3 and Visual Studio Build Tools, then `npm install` again.

## First-run setup: calibrate the button position

Before the first run you must tell AntiNudge where Antigravity's red stop button lives on your screen.

1. In Antigravity, prompt the agent to do anything so it starts working — the **red stop button** must be visible in the chat input.
2. Open the command palette (`Ctrl+Shift+P`) and run **`AntiNudge: Calibrate Button Position`**.
3. You'll see a status-bar countdown. **During the countdown**, hover your mouse cursor over the red square (anywhere bright-red is fine).
4. When the countdown hits 0, the plugin records your cursor's screen coordinates and shows a confirmation toast.

You only need to recalibrate if you move/resize the Antigravity window or change display scaling.

## Usage

1. Have your `PRD.md` (or whatever task file you configured) open in Antigravity.
2. Prompt the agent: *"Work through tasks in PRD.md, record completions in progress.txt"*.
3. Once the agent is actively working (red stop button visible), run **`AntiNudge: Start`** from the command palette or click the status bar item.
4. Walk away. The plugin will keep nudging the agent forward until the iteration count is exhausted.
5. Stop at any time with **`AntiNudge: Stop`** or by clicking the status bar item.

**Important safety constraints:**
- The plugin only types if the active window's title contains "Antigravity". This stops it from typing into the wrong window if focus shifts.
- It does **not** clear the chat input before typing, so if there's stale text the message gets appended (not destructive).
- Hard 30-second timeout in `WAITING_FOR_RESTART` means a stuck loop self-aborts.

## Configuration

All settings under `antinudge.*` in VSCode settings.

**Standard:**
- `iterations` (default `50`) — max continue messages to send.
- `taskFile` (default `"PRD.md"`) — filename referenced in the message.
- `progressFile` (default `"progress.txt"`) — filename for completions.
- `continueMessage` — message template; supports `{taskFile}` and `{progressFile}` placeholders.

**Calibration (set automatically by the Calibrate command):**
- `buttonPixelX`, `buttonPixelY` — screen coords of the red stop button. `-1` means uncalibrated.

**Multitasking:**
- `autoFocusAntigravity` (default `false`) — when `true`, AntiNudge briefly brings Antigravity to the foreground before each send and restores your previous active window after. Lets you keep working in another window while the loop runs. When `false`, AntiNudge skips the send if Antigravity isn't the active window.

**Advanced (rarely touched):**
- `pollIntervalMs`, `idleConfirmPolls`, `confirmRunningTimeoutMs`, `restartTimeoutMs`, `clickOffsetX`, `clickOffsetY`, `typingDelayMs`. See settings UI for details.

## Commands

| Command | What it does |
|---|---|
| `AntiNudge: Start` | Begin the loop (agent must already be running). |
| `AntiNudge: Stop` | Cancel the loop. |
| `AntiNudge: Toggle` | Start or stop based on current state. Bound to the status-bar click. |
| `AntiNudge: Reset Counter` | Clear COMPLETED/ERROR state, return to IDLE. |
| `AntiNudge: Calibrate Button Position` | Capture cursor coords for pixel detection. |

## Smoke test

After install + calibrate, run a quick 2-iteration test:

1. Set `antinudge.iterations` to `2`.
2. Create a tiny `PRD.md` with two trivial tasks.
3. Manually prompt the agent: *"Work through tasks in PRD.md, record progress in progress.txt"*.
4. When the red stop button appears, run `AntiNudge: Start`.
5. Verify status bar transitions through states (`$(eye)` watching → `$(arrow-right)` sending → `$(clock)` waiting → back to `$(eye)`).
6. Verify counter advances to `1/2` then `2/2`.
7. Verify a "completed 2 iterations" toast at the end.

## Troubleshooting

- **"Antigravity not active" / send skipped repeatedly** — either keep the Antigravity window focused, or enable `antinudge.autoFocusAntigravity`.
- **Plugin clicks but typing goes to wrong place** — adjust `clickOffsetX` / `clickOffsetY` so the click lands inside the chat input box (relative to the calibrated red-button position).
- **Detection always says "not red"** — the calibration drifted (window moved, theme changed). Re-run `AntiNudge: Calibrate Button Position`.
- **Multi-monitor setup** — v1 scans the primary monitor only. Place Antigravity on the primary display.
- **HiDPI / display scaling** — recalibrate after changing scaling.

Open the `AntiNudge` Output channel for verbose pixel samples and state-transition logs — that's the first place to look when something doesn't behave as expected.

## License

MIT
