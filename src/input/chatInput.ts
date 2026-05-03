import {
  mouse,
  keyboard,
  Point,
  Button,
  Key,
  straightTo,
} from '@nut-tree-fork/nut-js';
import { libnut } from '@nut-tree-fork/libnut/dist/import_libnut';
import type { IChatInput, Position, SendOptions } from '../loop/types';
import { Logger } from '../logger';

export class WindowNotActiveError extends Error {
  constructor(public readonly activeTitle: string) {
    super(`Active window "${activeTitle}" does not contain "Antigravity"; aborting to avoid typing in the wrong place.`);
    this.name = 'WindowNotActiveError';
  }
}

export class ChatInput implements IChatInput {
  constructor(private readonly logger: Logger) {}

  async sendMessage(text: string, anchor: Position, opts: SendOptions): Promise<void> {
    const activeTitle = this._getActiveWindowTitle();
    if (!activeTitle.toLowerCase().includes('antigravity')) {
      this.logger.info(`refusing to send: active window is "${activeTitle}", not Antigravity`);
      throw new WindowNotActiveError(activeTitle);
    }

    const clickX = anchor.x + opts.clickOffsetX;
    const clickY = anchor.y + opts.clickOffsetY;

    if (opts.shouldCancel()) return;

    this.logger.debug(`clicking chat input at ${clickX},${clickY}`);
    await mouse.move(straightTo(new Point(clickX, clickY)));
    await mouse.click(Button.LEFT);
    await this._sleep(80);

    // Re-check active window AFTER the click — a modal dialog may have stolen focus.
    const postClickTitle = this._getActiveWindowTitle();
    if (!postClickTitle.toLowerCase().includes('antigravity')) {
      this.logger.info(`refusing to type: post-click active window is "${postClickTitle}"`);
      throw new WindowNotActiveError(postClickTitle);
    }

    if (opts.shouldCancel()) return;

    keyboard.config.autoDelayMs = opts.typingDelayMs;
    this.logger.debug(`typing ${text.length} chars`);
    for (const char of text) {
      if (opts.shouldCancel()) {
        this.logger.debug('typing cancelled');
        return;
      }
      await keyboard.type(char);
    }

    if (opts.shouldCancel()) return;

    this.logger.debug('pressing Enter');
    await keyboard.pressKey(Key.Return);
    await keyboard.releaseKey(Key.Return);
  }

  private _getActiveWindowTitle(): string {
    try {
      const handle = libnut.getActiveWindow();
      return libnut.getWindowTitle(handle);
    } catch (err) {
      this.logger.debug(`failed to read active window title: ${(err as Error).message}`);
      return '';
    }
  }

  private _sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
