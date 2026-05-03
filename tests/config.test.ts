import { describe, it, expect } from 'vitest';
import { templateMessage } from '../src/config';

describe('templateMessage', () => {
  it('substitutes {taskFile}', () => {
    const result = templateMessage('work on {taskFile}', 'PRD.md', 'progress.txt');
    expect(result).toBe('work on PRD.md');
  });

  it('substitutes {progressFile}', () => {
    const result = templateMessage('record in {progressFile}', 'PRD.md', 'progress.txt');
    expect(result).toBe('record in progress.txt');
  });

  it('substitutes both placeholders', () => {
    const result = templateMessage(
      'tasks in {taskFile}, log to {progressFile}',
      'TASKS.md',
      'log.txt',
    );
    expect(result).toBe('tasks in TASKS.md, log to log.txt');
  });

  it('substitutes the same placeholder multiple times', () => {
    const result = templateMessage('{taskFile} and {taskFile}', 'PRD.md', 'progress.txt');
    expect(result).toBe('PRD.md and PRD.md');
  });

  it('passes through messages with no placeholders', () => {
    const result = templateMessage('plain message', 'PRD.md', 'progress.txt');
    expect(result).toBe('plain message');
  });
});
