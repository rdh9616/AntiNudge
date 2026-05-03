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
  buttonPixelX: number;
  buttonPixelY: number;
  autoFocusAntigravity: boolean;
};

export type SendOptions = {
  clickOffsetX: number;
  clickOffsetY: number;
  typingDelayMs: number;
  autoFocus: boolean;
  shouldCancel: () => boolean;
};

export interface IButtonDetector {
  findStopButton(): Promise<Position | null>;
}

export interface IChatInput {
  sendMessage(text: string, anchor: Position, opts: SendOptions): Promise<void>;
}

export type LoopStatusListener = (status: LoopStatus) => void;
