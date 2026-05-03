declare module '@nut-tree-fork/libnut' {
  export interface Bitmap {
    width: number;
    height: number;
    image: Buffer;
    byteWidth: number;
    bitsPerPixel: number;
    bytesPerPixel: number;
  }

  export interface Point {
    x: number;
    y: number;
  }

  export interface Screen {
    capture(x?: number, y?: number, width?: number, height?: number): Bitmap;
  }

  export const screen: Screen;
  export function getMousePos(): Point;
}
