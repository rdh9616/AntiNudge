import {
  LoopState,
  type LoopConfig,
  type LoopStatus,
  type LoopStatusListener,
  type Position,
  type IButtonDetector,
  type IChatInput,
} from './types';
import { templateMessage } from '../config';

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

  onStateChange(listener: LoopStatusListener): () => void {
    this._listeners.push(listener);
    return () => {
      const idx = this._listeners.indexOf(listener);
      if (idx !== -1) this._listeners.splice(idx, 1);
    };
  }

  start(): void {
    if (this._state !== LoopState.IDLE) return;
    this._cancelled = false;
    this._iteration = 0;
    this._anchor = null;
    this._missCount = 0;
    this._errorMessage = undefined;
    this._enterConfirmingRunning();
  }

  stop(): void {
    if (this._state === LoopState.IDLE) return;
    this._cancelled = true;
    this._clearTimers();
    this._setState(LoopState.IDLE);
  }

  resetCounter(): void {
    if (this._state === LoopState.COMPLETED || this._state === LoopState.ERROR) {
      this._cancelled = false;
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
        autoFocus: cfg.autoFocusAntigravity,
        shouldCancel: () => this._cancelled,
      });
    } catch (err) {
      if (this._cancelled) return;
      const error = err as Error;
      if (error.name === 'WindowNotActiveError') {
        // Active window isn't Antigravity — abort this send and go back to
        // watching. The agent never received the message, so on the next
        // idle-detection we'll try again.
        this._missCount = 0;
        this._enterWatchingForIdle();
        return;
      }
      this._enterError(`Failed to send message: ${error.message}`);
      return;
    }
    if (this._cancelled || this._state !== LoopState.SENDING) return;
    this._enterWaitingForRestart();
  }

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

  private _enterError(message: string): void {
    this._clearTimers();
    this._errorMessage = message;
    this._setState(LoopState.ERROR);
  }
}
