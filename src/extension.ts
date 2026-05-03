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
