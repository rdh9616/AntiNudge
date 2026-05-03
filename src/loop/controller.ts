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
}
