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
