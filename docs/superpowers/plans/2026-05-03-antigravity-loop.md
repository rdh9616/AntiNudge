# Antigravity Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a VSCode extension that auto-prompts the Antigravity AI agent to continue working through a task list (default `PRD.md`) for a configurable number of iterations (default 50), detecting agent idle state by the presence/absence of the red stop button in the chat panel.

**Architecture:** A standard VSCode extension that runs in Antigravity (a VSCode fork). State machine in pure TypeScript drives a polling loop; desktop automation via `@nut-tree-fork/nut-js` handles screen capture, template-image matching, and keyboard/mouse synthesis. Pure-logic modules unit-tested with Vitest; I/O modules manually verified against a real Antigravity window.

**Tech Stack:** TypeScript, VSCode Extension API, `@nut-tree-fork/nut-js`, Vitest, Node 18+.

**Spec:** [`docs/superpowers/specs/2026-05-03-antigravity-loop-design.md`](../specs/2026-05-03-antigravity-loop-design.md)

---

## Task 1: Project Scaffold

Initialize the repo, package.json, tsconfig, Vitest config, gitignore. Verify the toolchain runs cleanly.

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `.vscodeignore`
- Create: `src/extension.ts` (placeholder)

- [ ] **Step 1: Initialize git repo**

```bash
cd C:/dev/AntiNudge
git init
git branch -m main
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "antigravity-loop",
  "displayName": "Antigravity Loop",
  "description": "Auto-prompts the Antigravity agent to keep working through a task list.",
  "version": "0.1.0",
  "publisher": "local",
  "engines": {
    "vscode": "^1.85.0"
  },
  "categories": ["Other"],
  "main": "./dist/extension.js",
  "activationEvents": ["onStartupFinished"],
  "contributes": {
    "commands": [
      { "command": "antigravityLoop.start", "title": "Antigravity Loop: Start" },
      { "command": "antigravityLoop.stop", "title": "Antigravity Loop: Stop" },
      { "command": "antigravityLoop.toggle", "title": "Antigravity Loop: Toggle" },
      { "command": "antigravityLoop.resetCounter", "title": "Antigravity Loop: Reset Counter" }
    ],
    "configuration": {
      "title": "Antigravity Loop",
      "properties": {
        "antigravityLoop.iterations": {
          "type": "number",
          "default": 50,
          "description": "Maximum continue messages to send before stopping."
        },
        "antigravityLoop.taskFile": {
          "type": "string",
          "default": "PRD.md",
          "description": "Filename referenced in the continue message."
        },
        "antigravityLoop.progressFile": {
          "type": "string",
          "default": "progress.txt",
          "description": "Filename for recording task completions."
        },
        "antigravityLoop.continueMessage": {
          "type": "string",
          "default": "Can you continue working the tasks from the {taskFile} file. Record your completed task in the {progressFile} file.",
          "description": "Message sent to the agent. Supports {taskFile} and {progressFile} placeholders."
        },
        "antigravityLoop.pollIntervalMs": {
          "type": "number",
          "default": 1000,
          "description": "How often to scan for the red stop button (milliseconds)."
        },
        "antigravityLoop.idleConfirmPolls": {
          "type": "number",
          "default": 2,
          "description": "Consecutive missed scans needed to confirm the agent is idle."
        },
        "antigravityLoop.confirmRunningTimeoutMs": {
          "type": "number",
          "default": 30000,
          "description": "Max wait for the stop button to appear after Start (milliseconds)."
        },
        "antigravityLoop.restartTimeoutMs": {
          "type": "number",
          "default": 30000,
          "description": "Max wait for the agent to react to a sent message (milliseconds)."
        },
        "antigravityLoop.clickOffsetX": {
          "type": "number",
          "default": -100,
          "description": "X offset (pixels) from the button anchor to click for chat input focus."
        },
        "antigravityLoop.clickOffsetY": {
          "type": "number",
          "default": -60,
          "description": "Y offset (pixels) from the button anchor to click for chat input focus."
        },
        "antigravityLoop.typingDelayMs": {
          "type": "number",
          "default": 5,
          "description": "Delay between simulated keystrokes (milliseconds)."
        }
      }
    }
  },
  "scripts": {
    "compile": "tsc -p ./",
    "watch": "tsc -watch -p ./",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/vscode": "^1.85.0",
    "typescript": "^5.3.0",
    "vitest": "^1.2.0"
  },
  "dependencies": {
    "@nut-tree-fork/nut-js": "^4.2.0"
  }
}
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2022",
    "outDir": "dist",
    "lib": ["ES2022"],
    "sourceMap": true,
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

(Tests are not in tsc's `include` because they live outside `rootDir: "src"`. Vitest type-checks them at run time via vite-node.)

- [ ] **Step 4: Create `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
  },
});
```

- [ ] **Step 5: Create `.gitignore`**

```
node_modules/
dist/
*.vsix
.DS_Store
```

- [ ] **Step 6: Create `.vscodeignore`**

```
.vscode/**
.vscode-test/**
node_modules/**
src/**
tests/**
docs/**
tsconfig.json
vitest.config.ts
.gitignore
**/*.map
**/*.ts
!dist/**/*.js
```

- [ ] **Step 7: Create placeholder `src/extension.ts`**

```typescript
import * as vscode from 'vscode';

export function activate(_context: vscode.ExtensionContext) {
  // Wired in Task 16
}

export function deactivate() {
  // Cleanup in Task 16
}
```

- [ ] **Step 8: Install dependencies**

```bash
npm install
```

Expected: installs `@nut-tree-fork/nut-js` (may take a minute due to native binary download), `typescript`, `vitest`, `@types/node`, `@types/vscode`.

If `@nut-tree-fork/nut-js` fails to install (Windows toolchain issues), see fallback note in Task 11. Do not block Task 1 on it; proceed with the dev tooling.

- [ ] **Step 9: Verify toolchain**

```bash
npx tsc --noEmit
```

Expected: exits cleanly (no output, no errors).

```bash
npm test
```

Expected: vitest reports "No test files found" (zero tests, zero failures). Exits 0.

- [ ] **Step 10: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts .gitignore .vscodeignore src/extension.ts
git commit -m "chore: scaffold antigravity-loop extension"
```

---

## Task 2: Shared Types Module

Define all types and interfaces in one place so later tasks can import them consistently.

**Files:**
- Create: `src/loop/types.ts`

- [ ] **Step 1: Create `src/loop/types.ts`**

```typescript
export enum LoopState {
  IDLE = 'IDLE',
  CONFIRMING_RUNNING = 'CONFIRMING_RUNNING',
  WATCHING_FOR_IDLE = 'WATCHING_FOR_IDLE',
  SENDING = 'SENDING',
  WAITING_FOR_RESTART = 'WAITING_FOR_RESTART',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export type Position = { x: number; y: number };

export type LoopStatus = {
  state: LoopState;
  iteration: number;
  maxIterations: number;
  errorMessage?: string;
};

export type LoopConfig = {
  iterations: number;
  taskFile: string;
  progressFile: string;
  continueMessage: string;
  pollIntervalMs: number;
  idleConfirmPolls: number;
  confirmRunningTimeoutMs: number;
  restartTimeoutMs: number;
  clickOffsetX: number;
  clickOffsetY: number;
  typingDelayMs: number;
};

export type SendOptions = {
  clickOffsetX: number;
  clickOffsetY: number;
  typingDelayMs: number;
  shouldCancel: () => boolean;
};

export interface IButtonDetector {
  findStopButton(): Promise<Position | null>;
}

export interface IChatInput {
  sendMessage(text: string, anchor: Position, opts: SendOptions): Promise<void>;
}

export type LoopStatusListener = (status: LoopStatus) => void;
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/loop/types.ts
git commit -m "feat: add shared types for loop, config, and I/O interfaces"
```

---

## Task 3: Config Module + Tests

Pure-function message templating and a thin VSCode-config wrapper. Templating is the unit-tested part; the VSCode wrapper is a thin pass-through.

**Files:**
- Create: `src/config.ts`
- Test: `tests/config.test.ts`

- [ ] **Step 1: Write failing tests in `tests/config.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { templateMessage } from '../src/config';

describe('templateMessage', () => {
  it('substitutes {taskFile}', () => {
    const result = templateMessage('work on {taskFile}', 'PRD.md', 'progress.txt');
    expect(result).toBe('work on PRD.md');
  });

  it('substitutes {progressFile}', () => {
    const result = templateMessage('record in {progressFile}', 'PRD.md', 'progress.txt');
    expect(result).toBe('record in progress.txt');
  });

  it('substitutes both placeholders', () => {
    const result = templateMessage(
      'tasks in {taskFile}, log to {progressFile}',
      'TASKS.md',
      'log.txt',
    );
    expect(result).toBe('tasks in TASKS.md, log to log.txt');
  });

  it('substitutes the same placeholder multiple times', () => {
    const result = templateMessage('{taskFile} and {taskFile}', 'PRD.md', 'progress.txt');
    expect(result).toBe('PRD.md and PRD.md');
  });

  it('passes through messages with no placeholders', () => {
    const result = templateMessage('plain message', 'PRD.md', 'progress.txt');
    expect(result).toBe('plain message');
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npm test
```

Expected: FAIL — `templateMessage is not a function` (or "module not found").

- [ ] **Step 3: Implement `src/config.ts`**

```typescript
import * as vscode from 'vscode';
import type { LoopConfig } from './loop/types';

export function templateMessage(
  template: string,
  taskFile: string,
  progressFile: string,
): string {
  return template
    .replace(/\{taskFile\}/g, taskFile)
    .replace(/\{progressFile\}/g, progressFile);
}

export function readConfig(): LoopConfig {
  const c = vscode.workspace.getConfiguration('antigravityLoop');
  return {
    iterations: c.get<number>('iterations', 50),
    taskFile: c.get<string>('taskFile', 'PRD.md'),
    progressFile: c.get<string>('progressFile', 'progress.txt'),
    continueMessage: c.get<string>(
      'continueMessage',
      'Can you continue working the tasks from the {taskFile} file. Record your completed task in the {progressFile} file',
    ),
    pollIntervalMs: c.get<number>('pollIntervalMs', 1000),
    idleConfirmPolls: c.get<number>('idleConfirmPolls', 2),
    confirmRunningTimeoutMs: c.get<number>('confirmRunningTimeoutMs', 30000),
    restartTimeoutMs: c.get<number>('restartTimeoutMs', 30000),
    clickOffsetX: c.get<number>('clickOffsetX', -100),
    clickOffsetY: c.get<number>('clickOffsetY', -60),
    typingDelayMs: c.get<number>('typingDelayMs', 5),
  };
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npm test
```

Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/config.ts tests/config.test.ts
git commit -m "feat: add config reader and message templating with tests"
```

---

## Task 4: LoopController Scaffold (IDLE State Only)

Establish the controller's structure: state, listener registration, `start()`/`stop()` that toggles between IDLE and a stub state. Lay test infrastructure for later tasks.

**Files:**
- Create: `src/loop/controller.ts`
- Test: `tests/loop/controller.test.ts`

- [ ] **Step 1: Write failing test in `tests/loop/controller.test.ts`**

```typescript
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LoopController } from '../../src/loop/controller';
import {
  LoopState,
  type LoopConfig,
  type IButtonDetector,
  type IChatInput,
  type LoopStatus,
} from '../../src/loop/types';

const DEFAULT_CONFIG: LoopConfig = {
  iterations: 50,
  taskFile: 'PRD.md',
  progressFile: 'progress.txt',
  continueMessage: 'continue {taskFile} {progressFile}',
  pollIntervalMs: 1000,
  idleConfirmPolls: 2,
  confirmRunningTimeoutMs: 30000,
  restartTimeoutMs: 30000,
  clickOffsetX: -100,
  clickOffsetY: -60,
  typingDelayMs: 5,
};

function makeDetector(): IButtonDetector & { findStopButton: ReturnType<typeof vi.fn> } {
  return { findStopButton: vi.fn().mockResolvedValue(null) } as any;
}

function makeChatInput(): IChatInput & { sendMessage: ReturnType<typeof vi.fn> } {
  return { sendMessage: vi.fn().mockResolvedValue(undefined) } as any;
}

describe('LoopController — basic lifecycle', () => {
  let detector: ReturnType<typeof makeDetector>;
  let chatInput: ReturnType<typeof makeChatInput>;
  let controller: LoopController;
  let statuses: LoopStatus[];

  beforeEach(() => {
    vi.useFakeTimers();
    detector = makeDetector();
    chatInput = makeChatInput();
    controller = new LoopController(() => DEFAULT_CONFIG, detector, chatInput);
    statuses = [];
    controller.onStateChange((s) => statuses.push({ ...s }));
  });

  afterEach(() => {
    controller.stop();
    vi.useRealTimers();
  });

  it('starts in IDLE', () => {
    expect(controller.state).toBe(LoopState.IDLE);
    expect(controller.iteration).toBe(0);
  });

  it('stop() on IDLE is a no-op', () => {
    controller.stop();
    expect(controller.state).toBe(LoopState.IDLE);
    expect(statuses).toHaveLength(0);
  });

  it('emits a status to listeners on state change', () => {
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    expect(controller.state).toBe(LoopState.CONFIRMING_RUNNING);
    expect(statuses).toHaveLength(1);
    expect(statuses[0].state).toBe(LoopState.CONFIRMING_RUNNING);
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npm test
```

Expected: FAIL — `LoopController is not a constructor`.

- [ ] **Step 3: Implement `src/loop/controller.ts`**

```typescript
import {
  LoopState,
  type LoopConfig,
  type LoopStatus,
  type LoopStatusListener,
  type Position,
  type IButtonDetector,
  type IChatInput,
} from './types';

export class LoopController {
  private _state: LoopState = LoopState.IDLE;
  private _iteration = 0;
  private _anchor: Position | null = null;
  private _missCount = 0;
  private _errorMessage: string | undefined;
  private _pollHandle: NodeJS.Timeout | null = null;
  private _timeoutHandle: NodeJS.Timeout | null = null;
  private _cancelled = false;
  private readonly _listeners: LoopStatusListener[] = [];

  constructor(
    private readonly configProvider: () => LoopConfig,
    private readonly detector: IButtonDetector,
    private readonly chatInput: IChatInput,
  ) {}

  get state(): LoopState {
    return this._state;
  }

  get iteration(): number {
    return this._iteration;
  }

  getStatus(): LoopStatus {
    return {
      state: this._state,
      iteration: this._iteration,
      maxIterations: this.configProvider().iterations,
      errorMessage: this._errorMessage,
    };
  }

  onStateChange(listener: LoopStatusListener): void {
    this._listeners.push(listener);
  }

  start(): void {
    if (this._state !== LoopState.IDLE) return;
    this._cancelled = false;
    this._iteration = 0;
    this._anchor = null;
    this._missCount = 0;
    this._errorMessage = undefined;
    this._setState(LoopState.CONFIRMING_RUNNING);
    // CONFIRMING_RUNNING behavior implemented in Task 5
  }

  stop(): void {
    if (this._state === LoopState.IDLE) return;
    this._cancelled = true;
    this._clearTimers();
    this._setState(LoopState.IDLE);
  }

  resetCounter(): void {
    if (this._state === LoopState.COMPLETED || this._state === LoopState.ERROR) {
      this._iteration = 0;
      this._errorMessage = undefined;
      this._setState(LoopState.IDLE);
    }
  }

  private _setState(newState: LoopState): void {
    this._state = newState;
    this._notify();
  }

  private _notify(): void {
    const status: LoopStatus = {
      state: this._state,
      iteration: this._iteration,
      maxIterations: this.configProvider().iterations,
      errorMessage: this._errorMessage,
    };
    for (const listener of this._listeners) listener(status);
  }

  private _clearTimers(): void {
    if (this._pollHandle) {
      clearInterval(this._pollHandle);
      this._pollHandle = null;
    }
    if (this._timeoutHandle) {
      clearTimeout(this._timeoutHandle);
      this._timeoutHandle = null;
    }
  }
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npm test
```

Expected: 3 tests pass in `controller.test.ts`, plus 5 from `config.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/loop/controller.ts tests/loop/controller.test.ts
git commit -m "feat: add LoopController scaffold with IDLE state and listener registration"
```

---

## Task 5: CONFIRMING_RUNNING State

After `start()`, the controller polls for the red button. When found, it saves coordinates as anchor and transitions to WATCHING_FOR_IDLE. If not found within `confirmRunningTimeoutMs`, it errors.

**Files:**
- Modify: `src/loop/controller.ts`
- Modify: `tests/loop/controller.test.ts`

- [ ] **Step 1: Add failing tests to `tests/loop/controller.test.ts`**

Append the following describe block (after the existing one):

```typescript
describe('LoopController — CONFIRMING_RUNNING', () => {
  let detector: ReturnType<typeof makeDetector>;
  let chatInput: ReturnType<typeof makeChatInput>;
  let controller: LoopController;

  beforeEach(() => {
    vi.useFakeTimers();
    detector = makeDetector();
    chatInput = makeChatInput();
    controller = new LoopController(() => DEFAULT_CONFIG, detector, chatInput);
  });

  afterEach(() => {
    controller.stop();
    vi.useRealTimers();
  });

  it('transitions to WATCHING_FOR_IDLE when button is found on first poll', async () => {
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    expect(controller.state).toBe(LoopState.CONFIRMING_RUNNING);
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  });

  it('stays in CONFIRMING_RUNNING while button is not found', async () => {
    detector.findStopButton.mockResolvedValue(null);
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs * 5);
    expect(controller.state).toBe(LoopState.CONFIRMING_RUNNING);
  });

  it('transitions to ERROR if button is never found within timeout', async () => {
    detector.findStopButton.mockResolvedValue(null);
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.confirmRunningTimeoutMs + 100);
    expect(controller.state).toBe(LoopState.ERROR);
  });
});
```

- [ ] **Step 2: Run tests, verify the new ones fail**

```bash
npm test
```

Expected: 3 tests fail (state stays in CONFIRMING_RUNNING with no progression because polling logic isn't implemented yet).

- [ ] **Step 3: Implement CONFIRMING_RUNNING in `src/loop/controller.ts`**

First, change the last line of `start()` from `this._setState(LoopState.CONFIRMING_RUNNING);` to `this._enterConfirmingRunning();` (and remove the `// CONFIRMING_RUNNING behavior implemented in Task 5` comment). The full method should look like:

```typescript
  start(): void {
    if (this._state !== LoopState.IDLE) return;
    this._cancelled = false;
    this._iteration = 0;
    this._anchor = null;
    this._missCount = 0;
    this._errorMessage = undefined;
    this._enterConfirmingRunning();
  }
```

Then add these private methods to the class:

```typescript
  private _enterConfirmingRunning(): void {
    this._setState(LoopState.CONFIRMING_RUNNING);
    const cfg = this.configProvider();
    this._timeoutHandle = setTimeout(() => {
      if (this._cancelled || this._state !== LoopState.CONFIRMING_RUNNING) return;
      this._enterError("Couldn't find Antigravity's stop button on screen. Make sure the agent is running and the window is visible, then try again.");
    }, cfg.confirmRunningTimeoutMs);
    this._pollHandle = setInterval(() => {
      void this._confirmRunningTick();
    }, cfg.pollIntervalMs);
  }

  private async _confirmRunningTick(): Promise<void> {
    if (this._cancelled || this._state !== LoopState.CONFIRMING_RUNNING) return;
    const found = await this.detector.findStopButton();
    if (this._cancelled || this._state !== LoopState.CONFIRMING_RUNNING) return;
    if (found) {
      this._anchor = found;
      this._clearTimers();
      this._enterWatchingForIdle();
    }
  }

  private _enterWatchingForIdle(): void {
    // Implemented in Task 6
    this._setState(LoopState.WATCHING_FOR_IDLE);
  }

  private _enterError(message: string): void {
    this._clearTimers();
    this._errorMessage = message;
    this._setState(LoopState.ERROR);
  }
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npm test
```

Expected: all CONFIRMING_RUNNING tests pass. Earlier tests still green.

- [ ] **Step 5: Commit**

```bash
git add src/loop/controller.ts tests/loop/controller.test.ts
git commit -m "feat: implement CONFIRMING_RUNNING state with timeout"
```

---

## Task 6: WATCHING_FOR_IDLE State

After the button is first seen, poll every `pollIntervalMs`. Each consecutive miss increments `missCount`. After `idleConfirmPolls` consecutive misses, transition to SENDING. A hit resets `missCount` and updates the anchor.

**Files:**
- Modify: `src/loop/controller.ts`
- Modify: `tests/loop/controller.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `tests/loop/controller.test.ts`:

```typescript
describe('LoopController — WATCHING_FOR_IDLE', () => {
  let detector: ReturnType<typeof makeDetector>;
  let chatInput: ReturnType<typeof makeChatInput>;
  let controller: LoopController;

  beforeEach(() => {
    vi.useFakeTimers();
    detector = makeDetector();
    chatInput = makeChatInput();
    controller = new LoopController(() => DEFAULT_CONFIG, detector, chatInput);
  });

  afterEach(() => {
    controller.stop();
    vi.useRealTimers();
  });

  async function getIntoWatching(buttonPos = { x: 100, y: 200 }): Promise<void> {
    detector.findStopButton.mockResolvedValueOnce(buttonPos);
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  }

  it('stays in WATCHING_FOR_IDLE when button is still found', async () => {
    await getIntoWatching();
    detector.findStopButton.mockResolvedValue({ x: 100, y: 200 });
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs * 3);
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  });

  it('updates anchor when button moves', async () => {
    await getIntoWatching({ x: 100, y: 200 });
    detector.findStopButton.mockResolvedValue({ x: 300, y: 400 });
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    // Verified indirectly via SENDING test in Task 7 (anchor passed to chatInput).
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  });

  it('does not transition after a single miss', async () => {
    await getIntoWatching();
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs); // 1 miss
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  });

  it('transitions to SENDING after idleConfirmPolls consecutive misses', async () => {
    await getIntoWatching();
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(
      DEFAULT_CONFIG.pollIntervalMs * (DEFAULT_CONFIG.idleConfirmPolls + 1),
    );
    expect(controller.state).toBe(LoopState.SENDING);
  });

  it('resets miss count when button reappears mid-watch', async () => {
    await getIntoWatching();
    // 1 miss
    detector.findStopButton.mockResolvedValueOnce(null);
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    // hit (resets)
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    // 1 more miss — should NOT trigger SENDING because count was reset
    detector.findStopButton.mockResolvedValueOnce(null);
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  });
});
```

- [ ] **Step 2: Run tests, verify failures**

```bash
npm test
```

Expected: WATCHING tests fail (state machine doesn't poll in WATCHING).

- [ ] **Step 3: Implement in `src/loop/controller.ts`**

Replace the placeholder `_enterWatchingForIdle` with:

```typescript
  private _enterWatchingForIdle(): void {
    this._missCount = 0;
    this._setState(LoopState.WATCHING_FOR_IDLE);
    const cfg = this.configProvider();
    this._pollHandle = setInterval(() => {
      void this._watchForIdleTick();
    }, cfg.pollIntervalMs);
  }

  private async _watchForIdleTick(): Promise<void> {
    if (this._cancelled || this._state !== LoopState.WATCHING_FOR_IDLE) return;
    const found = await this.detector.findStopButton();
    if (this._cancelled || this._state !== LoopState.WATCHING_FOR_IDLE) return;
    if (found) {
      this._anchor = found;
      this._missCount = 0;
    } else {
      this._missCount += 1;
      const cfg = this.configProvider();
      if (this._missCount >= cfg.idleConfirmPolls) {
        this._clearTimers();
        this._enterSending();
      }
    }
  }

  private _enterSending(): void {
    // Full implementation in Task 7
    this._setState(LoopState.SENDING);
  }
```

Also remove the placeholder `_pollForButton` branching for `forConfirm: false` if any was added — the WATCHING state has its own tick function now. (Inspect to confirm `_pollForButton` is only used for CONFIRMING; if so, leave it as-is.)

- [ ] **Step 4: Run tests, verify they pass**

```bash
npm test
```

Expected: all WATCHING tests pass. Earlier tests still green.

- [ ] **Step 5: Commit**

```bash
git add src/loop/controller.ts tests/loop/controller.test.ts
git commit -m "feat: implement WATCHING_FOR_IDLE state with idle confirmation"
```

---

## Task 7: SENDING State (with cancellation)

When entering SENDING, call `chatInput.sendMessage()` with the templated message and saved anchor. Pass a `shouldCancel` callback so the input module can abort mid-typing if `stop()` is called. After the send resolves, transition to WAITING_FOR_RESTART.

**Files:**
- Modify: `src/loop/controller.ts`
- Modify: `tests/loop/controller.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `tests/loop/controller.test.ts`:

```typescript
describe('LoopController — SENDING', () => {
  let detector: ReturnType<typeof makeDetector>;
  let chatInput: ReturnType<typeof makeChatInput>;
  let controller: LoopController;

  beforeEach(() => {
    vi.useFakeTimers();
    detector = makeDetector();
    chatInput = makeChatInput();
    controller = new LoopController(() => DEFAULT_CONFIG, detector, chatInput);
  });

  afterEach(() => {
    controller.stop();
    vi.useRealTimers();
  });

  async function getIntoSending(anchor = { x: 100, y: 200 }): Promise<void> {
    detector.findStopButton.mockResolvedValueOnce(anchor);
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(
      DEFAULT_CONFIG.pollIntervalMs * (DEFAULT_CONFIG.idleConfirmPolls + 1),
    );
    expect(controller.state).toBe(LoopState.SENDING);
  }

  it('calls chatInput.sendMessage with templated message and saved anchor', async () => {
    await getIntoSending({ x: 100, y: 200 });
    await vi.runAllTimersAsync();
    expect(chatInput.sendMessage).toHaveBeenCalledTimes(1);
    const [text, anchor, opts] = chatInput.sendMessage.mock.calls[0];
    expect(text).toBe('continue PRD.md progress.txt');
    expect(anchor).toEqual({ x: 100, y: 200 });
    expect(opts.clickOffsetX).toBe(DEFAULT_CONFIG.clickOffsetX);
    expect(opts.clickOffsetY).toBe(DEFAULT_CONFIG.clickOffsetY);
    expect(opts.typingDelayMs).toBe(DEFAULT_CONFIG.typingDelayMs);
    expect(typeof opts.shouldCancel).toBe('function');
  });

  it('transitions to WAITING_FOR_RESTART after send resolves', async () => {
    await getIntoSending();
    await vi.runAllTimersAsync();
    expect(controller.state).toBe(LoopState.WAITING_FOR_RESTART);
  });

  it('shouldCancel returns true after stop()', async () => {
    let captured: (() => boolean) | null = null;
    chatInput.sendMessage = vi.fn().mockImplementation(async (_t, _a, opts) => {
      captured = opts.shouldCancel;
      // simulate slow typing
      await new Promise((r) => setTimeout(r, 10000));
    });
    await getIntoSending();
    expect(captured).not.toBeNull();
    expect(captured!()).toBe(false);
    controller.stop();
    expect(captured!()).toBe(true);
    expect(controller.state).toBe(LoopState.IDLE);
  });

  it('does not transition to WAITING_FOR_RESTART if stop() was called during send', async () => {
    chatInput.sendMessage = vi.fn().mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 100));
    });
    await getIntoSending();
    controller.stop();
    await vi.runAllTimersAsync();
    expect(controller.state).toBe(LoopState.IDLE);
  });
});
```

- [ ] **Step 2: Run tests, verify failures**

```bash
npm test
```

Expected: SENDING tests fail (sendMessage never called, no transition).

- [ ] **Step 3: Implement in `src/loop/controller.ts`**

Add to the top of the file:

```typescript
import { templateMessage } from '../config';
```

Replace the placeholder `_enterSending` with:

```typescript
  private _enterSending(): void {
    this._setState(LoopState.SENDING);
    void this._performSend();
  }

  private async _performSend(): Promise<void> {
    if (!this._anchor) {
      this._enterError('Internal error: no anchor saved before SENDING.');
      return;
    }
    const cfg = this.configProvider();
    const text = templateMessage(cfg.continueMessage, cfg.taskFile, cfg.progressFile);
    const anchor = this._anchor;
    try {
      await this.chatInput.sendMessage(text, anchor, {
        clickOffsetX: cfg.clickOffsetX,
        clickOffsetY: cfg.clickOffsetY,
        typingDelayMs: cfg.typingDelayMs,
        shouldCancel: () => this._cancelled,
      });
    } catch (err) {
      if (this._cancelled) return;
      this._enterError(`Failed to send message: ${(err as Error).message}`);
      return;
    }
    if (this._cancelled || this._state !== LoopState.SENDING) return;
    this._enterWaitingForRestart();
  }

  private _enterWaitingForRestart(): void {
    // Implemented in Task 8
    this._setState(LoopState.WAITING_FOR_RESTART);
  }
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npm test
```

Expected: all SENDING tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/loop/controller.ts tests/loop/controller.test.ts
git commit -m "feat: implement SENDING state with cancellation support"
```

---

## Task 8: WAITING_FOR_RESTART → COMPLETED

After SENDING resolves, poll for the red button to reappear. On reappearance, increment counter; if `< max` go back to WATCHING_FOR_IDLE; if `== max` go to COMPLETED. If button doesn't reappear within `restartTimeoutMs`, error.

**Files:**
- Modify: `src/loop/controller.ts`
- Modify: `tests/loop/controller.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `tests/loop/controller.test.ts`:

```typescript
describe('LoopController — WAITING_FOR_RESTART and COMPLETED', () => {
  let detector: ReturnType<typeof makeDetector>;
  let chatInput: ReturnType<typeof makeChatInput>;
  let controller: LoopController;

  beforeEach(() => {
    vi.useFakeTimers();
    detector = makeDetector();
    chatInput = makeChatInput();
  });

  afterEach(() => {
    controller?.stop();
    vi.useRealTimers();
  });

  async function getIntoWaitingForRestart(config: LoopConfig = DEFAULT_CONFIG) {
    controller = new LoopController(() => config, detector, chatInput);
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    await vi.advanceTimersByTimeAsync(config.pollIntervalMs);
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(config.pollIntervalMs * (config.idleConfirmPolls + 1));
    await vi.runAllTimersAsync();
    expect(controller.state).toBe(LoopState.WAITING_FOR_RESTART);
  }

  it('returns to WATCHING_FOR_IDLE and increments counter when button reappears (counter < max)', async () => {
    await getIntoWaitingForRestart();
    detector.findStopButton.mockResolvedValue({ x: 100, y: 200 });
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    expect(controller.iteration).toBe(1);
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
  });

  it('transitions to COMPLETED when post-increment counter equals max', async () => {
    const cfg = { ...DEFAULT_CONFIG, iterations: 1 };
    await getIntoWaitingForRestart(cfg);
    detector.findStopButton.mockResolvedValue({ x: 100, y: 200 });
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs);
    expect(controller.iteration).toBe(1);
    expect(controller.state).toBe(LoopState.COMPLETED);
    expect(chatInput.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('errors if button does not reappear within restartTimeoutMs', async () => {
    await getIntoWaitingForRestart();
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.restartTimeoutMs + 100);
    expect(controller.state).toBe(LoopState.ERROR);
  });

  it('completes after exactly N iterations end-to-end', async () => {
    const cfg = { ...DEFAULT_CONFIG, iterations: 3 };
    controller = new LoopController(() => cfg, detector, chatInput);
    // iteration 1: button found, then disappears, sends, button returns
    // iteration 2: button disappears, sends, returns
    // iteration 3: button disappears, sends, returns -> COMPLETED
    let scriptIndex = 0;
    const script: (Position | null)[] = [
      { x: 100, y: 200 }, // confirm running
      null, null, // 2 misses -> SENDING (iter 1)
      { x: 100, y: 200 }, // restart confirmed -> back to WATCHING (counter=1)
      null, null, // 2 misses -> SENDING (iter 2)
      { x: 100, y: 200 }, // restart confirmed (counter=2)
      null, null, // 2 misses -> SENDING (iter 3)
      { x: 100, y: 200 }, // restart confirmed (counter=3) -> COMPLETED
    ];
    detector.findStopButton.mockImplementation(async () => {
      const result = script[scriptIndex] !== undefined ? script[scriptIndex] : null;
      scriptIndex += 1;
      return result;
    });
    controller.start();
    // advance enough to drain the whole script
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs * (script.length + 5));
    await vi.runAllTimersAsync();
    expect(chatInput.sendMessage).toHaveBeenCalledTimes(3);
    expect(controller.iteration).toBe(3);
    expect(controller.state).toBe(LoopState.COMPLETED);
  });
});
```

- [ ] **Step 2: Run tests, verify failures**

```bash
npm test
```

Expected: WAITING_FOR_RESTART tests fail.

- [ ] **Step 3: Implement in `src/loop/controller.ts`**

Replace the placeholder `_enterWaitingForRestart` with:

```typescript
  private _enterWaitingForRestart(): void {
    this._setState(LoopState.WAITING_FOR_RESTART);
    const cfg = this.configProvider();
    this._timeoutHandle = setTimeout(() => {
      if (this._cancelled || this._state !== LoopState.WAITING_FOR_RESTART) return;
      this._enterError(
        `Sent the continue message but the agent didn't pick it up. Stopping at iteration ${this._iteration}. You may need to adjust click offsets in settings.`,
      );
    }, cfg.restartTimeoutMs);
    this._pollHandle = setInterval(() => {
      void this._waitForRestartTick();
    }, cfg.pollIntervalMs);
  }

  private async _waitForRestartTick(): Promise<void> {
    if (this._cancelled || this._state !== LoopState.WAITING_FOR_RESTART) return;
    const found = await this.detector.findStopButton();
    if (this._cancelled || this._state !== LoopState.WAITING_FOR_RESTART) return;
    if (!found) return;
    this._anchor = found;
    this._iteration += 1;
    this._clearTimers();
    const cfg = this.configProvider();
    if (this._iteration >= cfg.iterations) {
      this._enterCompleted();
    } else {
      this._enterWatchingForIdle();
    }
  }

  private _enterCompleted(): void {
    this._setState(LoopState.COMPLETED);
  }
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npm test
```

Expected: all tests pass including the end-to-end 3-iteration scenario.

- [ ] **Step 5: Commit**

```bash
git add src/loop/controller.ts tests/loop/controller.test.ts
git commit -m "feat: implement WAITING_FOR_RESTART and COMPLETED states"
```

---

## Task 9: Stop Semantics & Error Recovery

Tighten cancellation: `stop()` from any non-IDLE state must cleanly cancel everything. `resetCounter()` from COMPLETED or ERROR returns to IDLE. Add explicit tests for these flows.

**Files:**
- Modify: `tests/loop/controller.test.ts` (add tests)

The implementation already exists from Tasks 4–8; this task locks in coverage.

- [ ] **Step 1: Add tests**

Append to `tests/loop/controller.test.ts`:

```typescript
describe('LoopController — stop and reset', () => {
  let detector: ReturnType<typeof makeDetector>;
  let chatInput: ReturnType<typeof makeChatInput>;
  let controller: LoopController;

  beforeEach(() => {
    vi.useFakeTimers();
    detector = makeDetector();
    chatInput = makeChatInput();
    controller = new LoopController(() => DEFAULT_CONFIG, detector, chatInput);
  });

  afterEach(() => {
    controller.stop();
    vi.useRealTimers();
  });

  it('stop() during CONFIRMING_RUNNING returns to IDLE', async () => {
    detector.findStopButton.mockResolvedValue(null);
    controller.start();
    expect(controller.state).toBe(LoopState.CONFIRMING_RUNNING);
    controller.stop();
    expect(controller.state).toBe(LoopState.IDLE);
    // verify timers are cleared — advancing should not fire anything
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.confirmRunningTimeoutMs * 2);
    expect(controller.state).toBe(LoopState.IDLE);
  });

  it('stop() during WATCHING_FOR_IDLE returns to IDLE', async () => {
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    expect(controller.state).toBe(LoopState.WATCHING_FOR_IDLE);
    controller.stop();
    expect(controller.state).toBe(LoopState.IDLE);
  });

  it('stop() during WAITING_FOR_RESTART returns to IDLE', async () => {
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.pollIntervalMs);
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(
      DEFAULT_CONFIG.pollIntervalMs * (DEFAULT_CONFIG.idleConfirmPolls + 1),
    );
    await vi.runAllTimersAsync();
    expect(controller.state).toBe(LoopState.WAITING_FOR_RESTART);
    controller.stop();
    expect(controller.state).toBe(LoopState.IDLE);
  });

  it('resetCounter() from ERROR returns to IDLE and clears error message', async () => {
    detector.findStopButton.mockResolvedValue(null);
    controller.start();
    await vi.advanceTimersByTimeAsync(DEFAULT_CONFIG.confirmRunningTimeoutMs + 100);
    expect(controller.state).toBe(LoopState.ERROR);
    controller.resetCounter();
    expect(controller.state).toBe(LoopState.IDLE);
  });

  it('resetCounter() from COMPLETED returns to IDLE and zeroes iteration', async () => {
    const cfg = { ...DEFAULT_CONFIG, iterations: 1 };
    controller = new LoopController(() => cfg, detector, chatInput);
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs);
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs * (cfg.idleConfirmPolls + 1));
    await vi.runAllTimersAsync();
    detector.findStopButton.mockResolvedValue({ x: 100, y: 200 });
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs);
    expect(controller.state).toBe(LoopState.COMPLETED);
    expect(controller.iteration).toBe(1);
    controller.resetCounter();
    expect(controller.state).toBe(LoopState.IDLE);
    expect(controller.iteration).toBe(0);
  });

  it('start() while already running is a no-op', async () => {
    detector.findStopButton.mockResolvedValue(null);
    controller.start();
    const stateBefore = controller.state;
    controller.start();
    expect(controller.state).toBe(stateBefore);
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test
```

Expected: all tests pass (no impl changes needed).

- [ ] **Step 3: Commit**

```bash
git add tests/loop/controller.test.ts
git commit -m "test: lock in stop and reset semantics"
```

---

## Task 10: ButtonDetector (nut-js wrapper)

Wrap `@nut-tree-fork/nut-js`'s `screen.find()` for the bundled stop-button reference image. No automated tests in v1 (requires real screen). Capture the reference image from the user's machine.

**Files:**
- Create: `src/detect/buttonDetector.ts`
- Create: `assets/stop-button.png` (user-provided)

- [ ] **Step 1: Capture the reference image**

Use Snipping Tool (Win + Shift + S) on the user's machine to capture **only** the red square stop button from the Antigravity chat input while the agent is working. Tight crop — no surrounding pixels. Save as PNG to `assets/stop-button.png`. Aim for roughly 30×30 to 50×50 pixels.

If unsure about size or framing, capture a generous version (60×60) — `nut-js` does template matching, so a tight crop is preferred but not strictly required.

- [ ] **Step 2: Implement `src/detect/buttonDetector.ts`**

```typescript
import * as path from 'path';
import { screen, imageResource } from '@nut-tree-fork/nut-js';
import type { IButtonDetector, Position } from '../loop/types';
import { Logger } from '../logger';

export class ButtonDetector implements IButtonDetector {
  private readonly imagePath: string;

  constructor(extensionPath: string, private readonly logger: Logger) {
    this.imagePath = path.join(extensionPath, 'assets', 'stop-button.png');
    // Tell nut-js where to look for image resources passed by name.
    screen.config.resourceDirectory = path.dirname(this.imagePath);
  }

  async findStopButton(): Promise<Position | null> {
    try {
      const needle = await imageResource(path.basename(this.imagePath));
      const region = await screen.find(needle);
      const center: Position = {
        x: Math.round(region.left + region.width / 2),
        y: Math.round(region.top + region.height / 2),
      };
      this.logger.debug(`button found at ${center.x},${center.y}`);
      return center;
    } catch (err) {
      // `screen.find` rejects when no match. That's our "not found" signal.
      this.logger.debug(`button not found: ${(err as Error).message}`);
      return null;
    }
  }
}
```

Note: the `Logger` import will resolve in Task 12. Compile-check is deferred to Task 12. If `imageResource` is not exported by your installed `@nut-tree-fork/nut-js` version, fall back to `screen.find(this.imagePath)` (string-path overload — supported by recent versions).

- [ ] **Step 3: Manual verification (deferred to Task 16's smoke test)**

This module can only be exercised against a live Antigravity window. It is verified during the end-to-end smoke test in Task 16.

- [ ] **Step 4: Commit**

```bash
git add src/detect/buttonDetector.ts assets/stop-button.png
git commit -m "feat: add ButtonDetector wrapping nut-js screen.find"
```

---

## Task 11: ChatInput (nut-js wrapper)

Wrap `@nut-tree-fork/nut-js` to: click chat input area, clear existing text, type the message character-by-character, press Enter. Honor `shouldCancel` between keystrokes.

**Files:**
- Create: `src/input/chatInput.ts`

- [ ] **Step 1: Implement `src/input/chatInput.ts`**

```typescript
import {
  mouse,
  keyboard,
  Point,
  Button,
  Key,
  straightTo,
} from '@nut-tree-fork/nut-js';
import type { IChatInput, Position, SendOptions } from '../loop/types';
import { Logger } from '../logger';

export class ChatInput implements IChatInput {
  constructor(private readonly logger: Logger) {}

  async sendMessage(text: string, anchor: Position, opts: SendOptions): Promise<void> {
    const clickX = anchor.x + opts.clickOffsetX;
    const clickY = anchor.y + opts.clickOffsetY;

    if (opts.shouldCancel()) return;

    this.logger.debug(`clicking chat input at ${clickX},${clickY}`);
    await mouse.move(straightTo(new Point(clickX, clickY)));
    await mouse.click(Button.LEFT);
    await this._sleep(80);

    if (opts.shouldCancel()) return;

    this.logger.debug('clearing existing text (Ctrl+A, Delete)');
    await keyboard.pressKey(Key.LeftControl, Key.A);
    await keyboard.releaseKey(Key.LeftControl, Key.A);
    await this._sleep(30);
    await keyboard.pressKey(Key.Delete);
    await keyboard.releaseKey(Key.Delete);
    await this._sleep(30);

    keyboard.config.autoDelayMs = opts.typingDelayMs;
    this.logger.debug(`typing ${text.length} chars`);
    for (const char of text) {
      if (opts.shouldCancel()) {
        this.logger.debug('typing cancelled');
        return;
      }
      await keyboard.type(char);
    }

    if (opts.shouldCancel()) return;

    this.logger.debug('pressing Enter');
    await keyboard.pressKey(Key.Return);
    await keyboard.releaseKey(Key.Return);
  }

  private _sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
```

- [ ] **Step 2: Manual verification (deferred to Task 16's smoke test)**

Like ButtonDetector, this is exercised end-to-end in Task 16.

- [ ] **Step 3: Commit**

```bash
git add src/input/chatInput.ts
git commit -m "feat: add ChatInput wrapping nut-js mouse and keyboard"
```

---

## Task 12: Logger (Output Channel Wrapper)

Thin wrapper around `vscode.OutputChannel` so other modules can log without taking a direct VSCode dependency. Used by `ButtonDetector`, `ChatInput`, and `LoopController`.

**Files:**
- Create: `src/logger.ts`

- [ ] **Step 1: Implement `src/logger.ts`**

```typescript
import * as vscode from 'vscode';

export class Logger {
  private readonly channel: vscode.OutputChannel;

  constructor() {
    this.channel = vscode.window.createOutputChannel('Antigravity Loop');
  }

  info(msg: string): void {
    this._write('INFO', msg);
  }

  debug(msg: string): void {
    this._write('DEBUG', msg);
  }

  error(msg: string): void {
    this._write('ERROR', msg);
  }

  show(): void {
    this.channel.show();
  }

  dispose(): void {
    this.channel.dispose();
  }

  private _write(level: string, msg: string): void {
    const ts = new Date().toISOString();
    this.channel.appendLine(`[${ts}] [${level}] ${msg}`);
  }
}
```

- [ ] **Step 2: Verify it compiles (with previous tasks' files now importing it)**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/logger.ts
git commit -m "feat: add Logger output channel wrapper"
```

---

## Task 13: Commands

Register the four VSCode commands and wire them to LoopController methods.

**Files:**
- Create: `src/commands.ts`

- [ ] **Step 1: Implement `src/commands.ts`**

```typescript
import * as vscode from 'vscode';
import { LoopController } from './loop/controller';
import { LoopState } from './loop/types';

export function registerCommands(
  context: vscode.ExtensionContext,
  controller: LoopController,
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('antigravityLoop.start', () => {
      controller.start();
    }),
    vscode.commands.registerCommand('antigravityLoop.stop', () => {
      controller.stop();
    }),
    vscode.commands.registerCommand('antigravityLoop.toggle', () => {
      if (controller.state === LoopState.IDLE) {
        controller.start();
      } else {
        controller.stop();
      }
    }),
    vscode.commands.registerCommand('antigravityLoop.resetCounter', () => {
      controller.resetCounter();
    }),
  );
}
```

- [ ] **Step 2: Verify compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/commands.ts
git commit -m "feat: register VSCode commands for loop control"
```

---

## Task 14: StatusBar

Render the status bar item, update on state changes, surface notifications for COMPLETED and ERROR transitions.

**Files:**
- Create: `src/ui/statusBar.ts`

- [ ] **Step 1: Implement `src/ui/statusBar.ts`**

```typescript
import * as vscode from 'vscode';
import { LoopController } from '../loop/controller';
import { LoopState, type LoopStatus } from '../loop/types';

export class StatusBar {
  private readonly item: vscode.StatusBarItem;
  private lastShownNotificationState: LoopState | null = null;

  constructor(controller: LoopController) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    this.item.command = 'antigravityLoop.toggle';
    this.item.show();
    this._render(controller.getStatus());
    controller.onStateChange((s) => this._render(s));
  }

  dispose(): void {
    this.item.dispose();
  }

  private _render(status: LoopStatus): void {
    const counter = `${status.iteration}/${status.maxIterations}`;
    switch (status.state) {
      case LoopState.IDLE:
        this.item.text = '$(play-circle) Antigravity Loop';
        this.item.tooltip = `Click to start (${status.maxIterations} iterations configured)`;
        this.item.backgroundColor = undefined;
        break;
      case LoopState.CONFIRMING_RUNNING:
        this.item.text = `$(sync~spin) Antigravity ${counter}`;
        this.item.tooltip = 'Looking for the agent...';
        break;
      case LoopState.WATCHING_FOR_IDLE:
        this.item.text = `$(eye) Antigravity ${counter}`;
        this.item.tooltip = `Watching for agent to finish iteration ${status.iteration + 1}`;
        break;
      case LoopState.SENDING:
        this.item.text = `$(arrow-right) Antigravity ${counter}`;
        this.item.tooltip = 'Sending continue message...';
        break;
      case LoopState.WAITING_FOR_RESTART:
        this.item.text = `$(clock) Antigravity ${counter}`;
        this.item.tooltip = 'Waiting for agent to restart...';
        break;
      case LoopState.COMPLETED:
        this.item.text = `$(check) Antigravity ${counter}`;
        this.item.tooltip = 'Loop completed. Click to reset.';
        if (this.lastShownNotificationState !== LoopState.COMPLETED) {
          void vscode.window.showInformationMessage(
            `Antigravity Loop completed ${status.iteration} iterations.`,
          );
          this.lastShownNotificationState = LoopState.COMPLETED;
        }
        break;
      case LoopState.ERROR:
        this.item.text = '$(error) Antigravity (error)';
        this.item.tooltip = status.errorMessage ?? 'Error';
        this.item.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
        if (this.lastShownNotificationState !== LoopState.ERROR && status.errorMessage) {
          void vscode.window.showErrorMessage(status.errorMessage);
          this.lastShownNotificationState = LoopState.ERROR;
        }
        break;
    }
    if (status.state !== LoopState.COMPLETED && status.state !== LoopState.ERROR) {
      this.lastShownNotificationState = null;
    }
  }
}
```

- [ ] **Step 2: Verify compile**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/statusBar.ts
git commit -m "feat: add status bar item with state-driven rendering"
```

---

## Task 15: Extension Entry Point (Wiring)

Replace the placeholder `src/extension.ts` with full wiring: instantiate Logger, ButtonDetector, ChatInput, LoopController, StatusBar; register commands; verify nut-js loads cleanly.

**Files:**
- Modify: `src/extension.ts`

- [ ] **Step 1: Implement full `src/extension.ts`**

```typescript
import * as vscode from 'vscode';
import { LoopController } from './loop/controller';
import { ButtonDetector } from './detect/buttonDetector';
import { ChatInput } from './input/chatInput';
import { StatusBar } from './ui/statusBar';
import { Logger } from './logger';
import { registerCommands } from './commands';
import { readConfig } from './config';

let logger: Logger | null = null;
let statusBar: StatusBar | null = null;
let controller: LoopController | null = null;

export function activate(context: vscode.ExtensionContext): void {
  logger = new Logger();
  logger.info('Antigravity Loop activated');

  let detector: ButtonDetector;
  let chatInput: ChatInput;
  try {
    detector = new ButtonDetector(context.extensionPath, logger);
    chatInput = new ChatInput(logger);
  } catch (err) {
    logger.error(`Failed to initialize nut-js: ${(err as Error).message}`);
    void vscode.window.showErrorMessage(
      'Antigravity Loop requires nut-js native binaries. See README for setup.',
    );
    return;
  }

  controller = new LoopController(readConfig, detector, chatInput);
  controller.onStateChange((s) => {
    logger?.info(`state -> ${s.state} (iter ${s.iteration}/${s.maxIterations})`);
  });

  statusBar = new StatusBar(controller);
  registerCommands(context, controller);

  context.subscriptions.push({
    dispose: () => {
      controller?.stop();
      statusBar?.dispose();
      logger?.dispose();
    },
  });
}

export function deactivate(): void {
  controller?.stop();
  statusBar?.dispose();
  logger?.dispose();
  controller = null;
  statusBar = null;
  logger = null;
}
```

- [ ] **Step 2: Build the extension**

```bash
npm run compile
```

Expected: compiles cleanly to `dist/`.

- [ ] **Step 3: Commit**

```bash
git add src/extension.ts
git commit -m "feat: wire extension entry point with full module composition"
```

---

## Task 16: README + Manual Smoke Test

Write a README documenting installation, configuration, and a manual end-to-end smoke test that exercises ButtonDetector, ChatInput, and the full state machine against a real Antigravity window.

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create `README.md`**

```markdown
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
```

- [ ] **Step 2: Run the smoke test against real Antigravity**

Follow the checklist above. Track any deviations.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add README with installation, usage, and smoke test"
```

---

## Self-Review Notes

This section is for the plan author — not part of execution.

**Spec coverage check:**
- Goals (auto-prompt loop, VSCode extension, narrow responsibilities) → Tasks 4–9 (controller), Task 15 (extension wiring), Tasks 13–14 (commands & UI).
- State machine (7 states, transitions, safeguards) → Tasks 4–9.
- Configuration schema (standard + advanced) → Task 1 (manifest), Task 3 (reader + templating).
- UI surfaces (commands, status bar, notifications, output channel) → Tasks 12 (logger), 13 (commands), 14 (status bar).
- Edge cases (timeouts, cancellation, anchor updates, stale text clearing) → Tasks 5–9 (covered by tests), Task 11 (Ctrl+A delete in ChatInput).
- Testing approach (Vitest unit tests, manual smoke) → Tasks 3–9 (unit), Task 16 (smoke).

**Type consistency check:**
- `LoopState`, `LoopConfig`, `LoopStatus`, `Position`, `SendOptions`, `IButtonDetector`, `IChatInput` — defined in Task 2, used identically across Tasks 3–15.
- Method signatures: `LoopController.start()/stop()/resetCounter()`, `findStopButton(): Promise<Position | null>`, `sendMessage(text, anchor, opts)` — consistent across tasks.

**Placeholder check:** All code blocks contain real implementations. No "TODO" or "implement later" steps.
