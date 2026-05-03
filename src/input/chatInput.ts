import {
  mouse,
  keyboard,
  Point,
  Button,
  Key,
  straightTo,
} from '@nut-tree-fork/nut-js';
import type { IChatInput, Position, SendOptions } from '../loop/types';
import { Logger } from '../logger';

export class ChatInput implements IChatInput {
  constructor(private readonly logger: Logger) {}

  async sendMessage(text: string, anchor: Position, opts: SendOptions): Promise<void> {
    const clickX = anchor.x + opts.clickOffsetX;
    const clickY = anchor.y + opts.clickOffsetY;

    if (opts.shouldCancel()) return;

    this.logger.debug(`clicking chat input at ${clickX},${clickY}`);
    await mouse.move(straightTo(new Point(clickX, clickY)));
    await mouse.click(Button.LEFT);
    await this._sleep(80);

    if (opts.shouldCancel()) return;

    this.logger.debug('clearing existing text (Ctrl+A, Delete)');
    await keyboard.pressKey(Key.LeftControl, Key.A);
    await keyboard.releaseKey(Key.LeftControl, Key.A);
    await this._sleep(30);
    await keyboard.pressKey(Key.Delete);
    await keyboard.releaseKey(Key.Delete);
    await this._sleep(30);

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

  private _sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
