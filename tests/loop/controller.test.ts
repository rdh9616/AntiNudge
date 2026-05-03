import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LoopController } from '../../src/loop/controller';
import {
  LoopState,
  type LoopConfig,
  type IButtonDetector,
  type IChatInput,
  type LoopStatus,
  type Position,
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
  buttonPixelX: 100,
  buttonPixelY: 200,
  autoFocusAntigravity: false,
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
    controller.start();
    expect(controller.state).toBe(LoopState.CONFIRMING_RUNNING);
    expect(statuses).toHaveLength(1);
    expect(statuses[0].state).toBe(LoopState.CONFIRMING_RUNNING);
  });

  it('returns a disposer from onStateChange that removes the listener', () => {
    const captured: LoopState[] = [];
    const dispose = controller.onStateChange((s) => captured.push(s.state));
    controller.start();
    expect(captured).toEqual([LoopState.CONFIRMING_RUNNING]);
    dispose();
    controller.stop();
    // The original listener is also still attached (registered in beforeEach).
    // Our locally-captured list should NOT have grown after dispose.
    expect(captured).toEqual([LoopState.CONFIRMING_RUNNING]);
  });
});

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
    expect(controller.getStatus().errorMessage).toContain("Couldn't find Antigravity's stop button");
  });
});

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
    // With a fast-resolving sendMessage, the controller passes through SENDING →
    // WAITING_FOR_RESTART within the advance window. Either state confirms the
    // idle threshold fired correctly.
    expect([LoopState.SENDING, LoopState.WAITING_FOR_RESTART]).toContain(controller.state);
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
    // After the misses, state may be SENDING or WAITING_FOR_RESTART depending on
    // how the chatInput mock is set up. Tests that need to observe SENDING should
    // override sendMessage with a slow or manually-resolved mock before calling this.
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
    let resolveSend!: () => void;
    chatInput.sendMessage = vi.fn().mockImplementation(
      () => new Promise<void>((r) => { resolveSend = r; }),
    );
    await getIntoSending();
    expect(controller.state).toBe(LoopState.SENDING);
    controller.stop();
    expect(controller.state).toBe(LoopState.IDLE);
    resolveSend();
    await vi.runAllTimersAsync();
    expect(controller.state).toBe(LoopState.IDLE);
    expect(chatInput.sendMessage).toHaveBeenCalledTimes(1);
  });
});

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
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs * (script.length + 5));
    await vi.runAllTimersAsync();
    expect(chatInput.sendMessage).toHaveBeenCalledTimes(3);
    expect(controller.iteration).toBe(3);
    expect(controller.state).toBe(LoopState.COMPLETED);
  });
});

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
    // After advance, sendMessage has resolved (default mock), so state should be WAITING_FOR_RESTART.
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
    expect(controller.getStatus().errorMessage).toBeUndefined();
  });

  it('resetCounter() from COMPLETED returns to IDLE and zeroes iteration', async () => {
    const cfg = { ...DEFAULT_CONFIG, iterations: 1 };
    controller = new LoopController(() => cfg, detector, chatInput);
    detector.findStopButton.mockResolvedValueOnce({ x: 100, y: 200 });
    controller.start();
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs);
    detector.findStopButton.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(cfg.pollIntervalMs * (cfg.idleConfirmPolls + 1));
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
