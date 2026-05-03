declare module '@nut-tree-fork/libnut/dist/import_libnut' {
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

  export interface LibnutScreen {
    capture(x?: number, y?: number, width?: number, height?: number): Bitmap;
  }

  export interface Libnut {
    screen: LibnutScreen;
    getMousePos(): Point;
    getActiveWindow(): number;
    getWindowTitle(handle: number): string;
    getWindows(): number[];
    focusWindow(handle: number): void;
  }

  export const libnut: Libnut;
}
