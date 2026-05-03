import * as vscode from 'vscode';
import { libnut } from '@nut-tree-fork/libnut/dist/import_libnut';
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
    vscode.commands.registerCommand('antigravityLoop.calibrate', async () => {
      const seconds = 3;
      for (let i = seconds; i > 0; i -= 1) {
        vscode.window.setStatusBarMessage(
          `Calibrating in ${i}s — hover over Antigravity's red stop button...`,
          1100,
        );
        await new Promise((r) => setTimeout(r, 1000));
      }
      const pos = libnut.getMousePos();
      const cfg = vscode.workspace.getConfiguration('antigravityLoop');
      await cfg.update('buttonPixelX', pos.x, vscode.ConfigurationTarget.Global);
      await cfg.update('buttonPixelY', pos.y, vscode.ConfigurationTarget.Global);
      void vscode.window.showInformationMessage(
        `Antigravity Loop calibrated: button at (${pos.x}, ${pos.y}). You can now run "Antigravity Loop: Start".`,
      );
    }),
  );
}
