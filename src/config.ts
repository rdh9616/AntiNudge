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
      'Can you continue working the tasks from the {taskFile} file. Record your completed task in the {progressFile} file.',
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
