# Antigravity Loop — Design Spec

**Date:** 2026-05-03
**Status:** Approved (ready for implementation plan)

## Summary

A VSCode extension that automates iteration on a task-list workflow inside Google Antigravity. After the user manually kicks off the agent on a task file (e.g. `PRD.md`), the plugin watches the chat panel for the agent to go idle, then sends a configurable continue message ("Can you continue working the tasks from the PRD.md file. Record your completed task in the progress.txt file") followed by Enter. It repeats this for a configurable number of iterations (default 50).

Detection is screen-based: the plugin recognises the agent as "working" by the presence of the red stop button in the chat input, and as "idle" when that button is absent.

## Goals

- Free the user from manually re-prompting the agent between iterations of a long task list.
- Operate as a standard VSCode extension installable in Antigravity (which is a VSCode fork).
- Keep the plugin's responsibilities narrow: detect → send → count → stop. The plugin does not write `progress.txt`, does not parse `PRD.md`, and makes no decisions about task content.

## Non-Goals

- Direct integration with Antigravity's internal chat API (proprietary, not reliably exposed).
- Generating the agent's first prompt — the user kicks the agent off manually.
- Cross-platform parity beyond what `nut-js` provides automatically. Primary target is Windows.
- Persisting loop state across VSCode reloads.
- Reading or editing `progress.txt` or `PRD.md`. Both are owned by the agent.

## Architecture

The extension runs in Antigravity's standard VSCode extension host. To interact with the agent's chat panel — which is a proprietary native/webview component — it uses **desktop-level automation** via the `@nut-tree-fork/nut-js` library: capturing the screen, locating a bundled reference image of the red stop button, and synthesising mouse/keyboard input.

```
[User starts agent manually in Antigravity chat]
            │
            ▼
[User runs "Start Loop" command or clicks status bar]
            │
            ▼
   ┌─────────────────────┐
   │  Watch: red button  │ ←──┐
   │  visible?           │    │
   └─────────┬───────────┘    │
             │                │
       Yes (working)          │
             ▼                │
   ┌─────────────────────┐    │
   │  Wait, keep polling │    │
   │  every 1s           │    │
   └─────────┬───────────┘    │
             │                │
        Button gone           │
        (2 polls in a row)    │
             ▼                │
   ┌─────────────────────┐    │
   │  Type continue msg  │    │
   │  + press Enter      │    │
   └─────────┬───────────┘    │
             │                │
   iteration < max ──────────┘
             │
   iteration == max → done
```

The plugin remembers the last known coordinates of the red button so it knows where to click to focus the chat input before typing.

## Modules

| Module | File | Responsibility |
|--------|------|----------------|
| Extension entry | `src/extension.ts` | `activate()` / `deactivate()`. Wires modules together; owns no state. |
| LoopController | `src/loop/controller.ts` | Owns the state machine. Drives the polling timer. Emits state-change events. The only stateful module. |
| ButtonDetector | `src/detect/buttonDetector.ts` | `findStopButton(): Promise<{x, y} \| null>`. Wraps `nut-js`'s `screen.find()` against the bundled reference PNG. |
| ChatInput | `src/input/chatInput.ts` | `sendMessage(text, anchorPos)`. Clicks at anchor, clears existing text, types message, presses Enter. Wraps `nut-js` mouse + keyboard. |
| StatusBar | `src/ui/statusBar.ts` | Renders the status bar item, updates on state changes. Click → toggles start/stop. |
| Commands | `src/commands.ts` | Registers `antigravityLoop.start`, `antigravityLoop.stop`, `antigravityLoop.toggle`, `antigravityLoop.resetCounter`. Delegates to LoopController. |
| Config | `src/config.ts` | Reads + validates VSCode settings. Single source of configuration. |

**Key boundaries:**
- `ButtonDetector` and `ChatInput` are the only modules that touch `nut-js`. Both can be swapped for mocks in tests.
- `LoopController` knows nothing about VSCode UI — it can be exercised entirely in unit tests.
- No cycles: `extension.ts` wires everything; `StatusBar` subscribes to `LoopController` events; `Commands` calls `LoopController` methods; `LoopController` calls `ButtonDetector` and `ChatInput`.

## State Machine

Seven states. Transitions are driven either by button-detection results or by user commands.

| State | Description |
|-------|-------------|
| `IDLE` | Nothing running. |
| `CONFIRMING_RUNNING` | Just started. Polls for the red button to appear; saves anchor coords on first hit. |
| `WATCHING_FOR_IDLE` | Polls for the button to disappear. Counts consecutive misses. |
| `SENDING` | Clicks the chat input, clears existing text, types the message, presses Enter. |
| `WAITING_FOR_RESTART` | Polls for the button to reappear, confirming the agent picked up the message. |
| `COMPLETED` | Iteration counter hit max. Auto-returns to IDLE after a notification. |
| `ERROR` | A timeout fired or an unrecoverable failure occurred. Surfaces a notification; user dismisses to return to IDLE. |

**Transitions:**

- `IDLE → CONFIRMING_RUNNING` on `start()`.
- `CONFIRMING_RUNNING → WATCHING_FOR_IDLE` on first button found (anchor saved).
- `CONFIRMING_RUNNING → ERROR` if no button found within `confirmRunningTimeoutMs`.
- `WATCHING_FOR_IDLE → SENDING` after `idleConfirmPolls` consecutive misses.
- `WATCHING_FOR_IDLE → WATCHING_FOR_IDLE` (anchor updated if button moved).
- `SENDING → WAITING_FOR_RESTART` after the message is typed and submitted.
- `WAITING_FOR_RESTART` on button reappearance: **first** increment the counter, **then** compare:
  - if `counter < max` → `WATCHING_FOR_IDLE`
  - if `counter == max` → `COMPLETED`
- `WAITING_FOR_RESTART → ERROR` if the button doesn't reappear within `restartTimeoutMs`.
- `COMPLETED → IDLE` automatically after notification.
- `ERROR → IDLE` on user dismissal of the error notification.
- Any state → `IDLE` on user `stop()` (timers cleared, in-flight typing aborted before Enter).

The counter therefore represents *the number of continue messages successfully delivered and confirmed*, not the number of attempts. With `max = 50`, the loop completes after the 50th confirmed restart.

**Why these specific safeguards:**

- The 2-poll idle confirmation prevents firing during brief UI redraws when the button is being swapped.
- `Ctrl+A` + `Delete` before typing prevents the message from being appended to whatever the user typed in the chat input.
- `WAITING_FOR_RESTART` prevents the plugin from sending a second message before the agent has reacted to the first.
- 30s timeouts on `CONFIRMING_RUNNING` and `WAITING_FOR_RESTART` prevent infinite hangs.

## Configuration Schema

VSCode settings under the `antigravityLoop` namespace. Two tiers.

**Standard:**

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `antigravityLoop.iterations` | number | `50` | Max iterations before stopping. |
| `antigravityLoop.taskFile` | string | `"PRD.md"` | Filename referenced in the continue message. |
| `antigravityLoop.progressFile` | string | `"progress.txt"` | Filename for recording completions. |
| `antigravityLoop.continueMessage` | string | `"Can you continue working the tasks from the {taskFile} file. Record your completed task in the {progressFile} file"` | Message sent to the agent. Supports `{taskFile}` and `{progressFile}` placeholders, substituted at send time. |

**Advanced:**

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `antigravityLoop.pollIntervalMs` | number | `1000` | How often to scan for the red button. |
| `antigravityLoop.idleConfirmPolls` | number | `2` | Consecutive missed scans needed to confirm idle. |
| `antigravityLoop.confirmRunningTimeoutMs` | number | `30000` | Max wait for the button to first appear after Start. |
| `antigravityLoop.restartTimeoutMs` | number | `30000` | Max wait for the agent to react to a sent message. |
| `antigravityLoop.clickOffsetX` | number | `-100` | X offset from the button anchor to click for chat input focus. |
| `antigravityLoop.clickOffsetY` | number | `-60` | Y offset from the button anchor to click for chat input focus. |
| `antigravityLoop.typingDelayMs` | number | `5` | Delay between simulated keystrokes. |

The reference button image is bundled with the extension (`assets/stop-button.png`). Not user-configurable in v1; updates ship via plugin releases.

## UI Surfaces

**Commands** (registered in `package.json`'s `contributes.commands`):

| Command ID | Title |
|------------|-------|
| `antigravityLoop.start` | `Antigravity Loop: Start` |
| `antigravityLoop.stop` | `Antigravity Loop: Stop` |
| `antigravityLoop.toggle` | `Antigravity Loop: Toggle` |
| `antigravityLoop.resetCounter` | `Antigravity Loop: Reset Counter` |

All available via `Ctrl+Shift+P`; users bind hotkeys via VSCode's keybinding UI.

**Status bar item** (left side, low priority):

| State | Display | Click |
|-------|---------|-------|
| IDLE | `$(play-circle) Antigravity Loop` | start |
| CONFIRMING_RUNNING | `$(sync~spin) Antigravity 0/50` | stop |
| WATCHING_FOR_IDLE | `$(eye) Antigravity 12/50` | stop |
| SENDING | `$(arrow-right) Antigravity 12/50` | stop |
| WAITING_FOR_RESTART | `$(clock) Antigravity 12/50` | stop |
| COMPLETED | `$(check) Antigravity 50/50` | reset |
| ERROR | `$(error) Antigravity (error)` | reset |

**Notifications** (toasts):

- Info on completion: "Antigravity Loop completed N iterations."
- Warning on user stop mid-loop: "Antigravity Loop stopped at N/M."
- Error on confirm-running timeout: "Couldn't find Antigravity's stop button on screen. Make sure the agent is running and the window is visible, then try again." (`Retry` button)
- Error on restart timeout: "Sent the continue message but the agent didn't pick it up. Stopping at iteration N. You may need to adjust click offsets in settings." (`Open Settings` button)

**Output channel** `Antigravity Loop`: debug log of state transitions, detection results, and actions taken. Used for diagnosing setup issues.

## Edge Cases

**Detection failures**

- Antigravity minimised / chat panel collapsed → confirm-running timeout fires with actionable error.
- HiDPI scaling → `nut-js` handles internally on Windows. If users report misses, add `referenceImageScale` setting.
- Reference image stale (Antigravity restyles button) → silent miss, confirm timeout. Resolution is a plugin update with new asset.
- Multi-monitor → v1 scans the primary monitor only. Documented limitation: place the Antigravity window on the primary display. Multi-monitor scanning can be added later if needed.
- Two Antigravity windows → first hit wins. Documented as "use one window at a time."

**Send-time failures**

- User clicked away → typing may go to wrong window. v1 documents "keep Antigravity visible." Auto-foreground deferred.
- Agent didn't pick up keystrokes → restart timeout fires; user advised to bump `typingDelayMs`.
- Stale text in chat input → `Ctrl+A` + `Delete` clears it; documented behavior.
- Enter interpreted as newline → unlikely; if reported, add `submitKey` setting.

**Loop / lifecycle**

- Stop during SENDING → typing aborts between keystrokes; Enter is not pressed.
- Settings changed mid-loop → applied at next state transition.
- Sleep / lock → timers pause; resume cleanly.
- VSCode reload → plugin re-activates in IDLE; no resume.
- `nut-js` native module fails to load → error at `activate()`; commands not registered.

**Safety boundaries**

- The plugin types only in the SENDING state; clicks and keystrokes are gated by the state machine.
- Hard cap via `iterations`; user can stop at any time via command, hotkey, or status bar click.
- No file modifications. The plugin reads settings, detects pixels, synthesises input. `progress.txt` and `PRD.md` are owned by the agent.
- No network calls.

## Testing Approach

**Framework:** Vitest for unit tests.

**LoopController state machine** (mocks `ButtonDetector` and `ChatInput`, fake clock):

- `start()` from IDLE → CONFIRMING_RUNNING; calls detector.
- Detector finds button in CONFIRMING → WATCHING_FOR_IDLE, anchor saved.
- Detector returns `null` for full timeout in CONFIRMING → ERROR.
- Detector returns `null` once then `{x,y}` in WATCHING → stays in WATCHING.
- Detector returns `null` for `idleConfirmPolls` in a row → SENDING.
- SENDING calls `ChatInput.sendMessage()` with templated message and saved anchor.
- After SENDING, transitions to WAITING_FOR_RESTART.
- Detector finds button in WAITING_FOR_RESTART → counter increments; if new counter < max, back to WATCHING.
- Detector finds button in WAITING_FOR_RESTART → counter increments; if new counter == max, transition to COMPLETED.
- Detector returns `null` for full timeout in WAITING_FOR_RESTART → ERROR.
- `stop()` from any state → IDLE, all timers cleared.
- `stop()` during SENDING → typing aborts before Enter.

**Config + message templating** (pure functions):

- `{taskFile}` and `{progressFile}` substituted in `continueMessage`.
- Defaults applied when settings absent.
- Invalid types caught with clear errors.

**Manual smoke test** (documented in README):

1. Install plugin, open Antigravity.
2. Set `iterations: 2`, `taskFile: "PRD.md"`.
3. Create a tiny `PRD.md` with two trivial tasks.
4. Manually prompt the agent: "Start working tasks in PRD.md, record progress in progress.txt".
5. After agent starts, run `Antigravity Loop: Start`.
6. Verify status bar increments, agent receives continue messages, plugin stops after 2 iterations.
7. Verify Stop command works at any point.

**Out of scope for v1 tests:** real screen capture, real keyboard/mouse simulation, VSCode Extension API integration tests.

## Open Questions

None at design approval. Implementation may surface tactical questions (e.g. exact reference-image dimensions, specific `nut-js` API choices) which will be resolved during the implementation plan.
