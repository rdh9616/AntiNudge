import * as vscode from 'vscode';

export class Logger {
  private readonly channel: vscode.OutputChannel;

  constructor() {
    this.channel = vscode.window.createOutputChannel('Antigravity Loop');
  }

  info(msg: string): void {
    this._write('INFO', msg);
  }

  debug(msg: string): void {
    this._write('DEBUG', msg);
  }

  error(msg: string): void {
    this._write('ERROR', msg);
  }

  show(): void {
    this.channel.show();
  }

  dispose(): void {
    this.channel.dispose();
  }

  private _write(level: string, msg: string): void {
    const ts = new Date().toISOString();
    this.channel.appendLine(`[${ts}] [${level}] ${msg}`);
  }
}
