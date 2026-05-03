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
