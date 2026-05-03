import * as vscode from 'vscode';
import { LoopController } from '../loop/controller';
import { LoopState, type LoopStatus } from '../loop/types';

export class StatusBar {
  private readonly item: vscode.StatusBarItem;
  private readonly disposeListener: () => void;
  private lastShownNotificationState: LoopState | null = null;

  constructor(controller: LoopController) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    this.item.command = 'antigravityLoop.toggle';
    this.item.show();
    this._render(controller.getStatus());
    this.disposeListener = controller.onStateChange((s) => this._render(s));
  }

  dispose(): void {
    this.disposeListener();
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
