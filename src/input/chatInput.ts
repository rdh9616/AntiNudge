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

const ANTIGRAVITY_TITLE_FRAGMENT = 'antigravity';

export class ChatInput implements IChatInput {
  constructor(private readonly logger: Logger) {}

  async sendMessage(text: string, anchor: Position, opts: SendOptions): Promise<void> {
    let originalWindow: number | null = null;

    if (opts.autoFocus) {
      try {
        originalWindow = libnut.getActiveWindow();
      } catch {
        originalWindow = null;
      }
      const target = this._findAntigravityWindow();
      if (target != null) {
        try {
          libnut.focusWindow(target);
          await this._sleep(150);
        } catch (err) {
          this.logger.debug(`focusWindow failed: ${(err as Error).message}`);
        }
      }
    }

    try {
      await this._send(text, anchor, opts);
    } finally {
      if (opts.autoFocus && originalWindow != null) {
        try {
          libnut.focusWindow(originalWindow);
        } catch (err) {
          this.logger.debug(`failed to restore previous window: ${(err as Error).message}`);
        }
      }
    }
  }

  private async _send(text: string, anchor: Position, opts: SendOptions): Promise<void> {
    const activeTitle = this._getActiveWindowTitle();
    if (!this._isAntigravityTitle(activeTitle)) {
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

    const postClickTitle = this._getActiveWindowTitle();
    if (!this._isAntigravityTitle(postClickTitle)) {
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

  private _findAntigravityWindow(): number | null {
    try {
      const handles = libnut.getWindows();
      for (const h of handles) {
        try {
          if (this._isAntigravityTitle(libnut.getWindowTitle(h))) {
            return h;
          }
        } catch {
          // skip windows whose title can't be read
        }
      }
    } catch (err) {
      this.logger.debug(`enumerate windows failed: ${(err as Error).message}`);
    }
    return null;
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

  private _isAntigravityTitle(title: string): boolean {
    return title.toLowerCase().includes(ANTIGRAVITY_TITLE_FRAGMENT);
  }

  private _sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
