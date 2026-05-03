import * as path from 'path';
import { screen, imageResource } from '@nut-tree-fork/nut-js';
import type { IButtonDetector, Position } from '../loop/types';
import { Logger } from '../logger';

export class ButtonDetector implements IButtonDetector {
  private readonly imagePath: string;

  constructor(extensionPath: string, private readonly logger: Logger) {
    this.imagePath = path.join(extensionPath, 'assets', 'stop-button.png');
    // Tell nut-js where to look for image resources passed by name.
    screen.config.resourceDirectory = path.dirname(this.imagePath);
  }

  async findStopButton(): Promise<Position | null> {
    try {
      const needle = await imageResource(path.basename(this.imagePath));
      const region = await screen.find(needle);
      const center: Position = {
        x: Math.round(region.left + region.width / 2),
        y: Math.round(region.top + region.height / 2),
      };
      this.logger.debug(`button found at ${center.x},${center.y}`);
      return center;
    } catch (err) {
      // `screen.find` rejects when no match. That's our "not found" signal.
      this.logger.debug(`button not found: ${(err as Error).message}`);
      return null;
    }
  }
}
