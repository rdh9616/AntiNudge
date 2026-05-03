import { libnut } from '@nut-tree-fork/libnut/dist/import_libnut';
import type { IButtonDetector, LoopConfig, Position } from '../loop/types';
import { Logger } from '../logger';

const RED_R_MIN = 180;
const RED_GB_MAX = 100;

export class ButtonDetector implements IButtonDetector {
  constructor(
    private readonly configProvider: () => LoopConfig,
    private readonly logger: Logger,
  ) {}

  async findStopButton(): Promise<Position | null> {
    const cfg = this.configProvider();
    if (cfg.buttonPixelX < 0 || cfg.buttonPixelY < 0) {
      this.logger.debug('button position not calibrated; run "Antigravity Loop: Calibrate Button Position"');
      return null;
    }
    try {
      const bitmap = libnut.screen.capture(cfg.buttonPixelX, cfg.buttonPixelY, 1, 1);
      const buf = bitmap.image as Buffer;
      const b = buf[0];
      const g = buf[1];
      const r = buf[2];
      const isRed = r > RED_R_MIN && g < RED_GB_MAX && b < RED_GB_MAX;
      this.logger.debug(
        `pixel @ ${cfg.buttonPixelX},${cfg.buttonPixelY}: r=${r} g=${g} b=${b} isRed=${isRed}`,
      );
      return isRed ? { x: cfg.buttonPixelX, y: cfg.buttonPixelY } : null;
    } catch (err) {
      this.logger.debug(`screen.capture failed: ${(err as Error).message}`);
      return null;
    }
  }
}
