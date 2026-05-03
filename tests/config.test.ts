import { describe, it, expect } from 'vitest';
import { templateMessage } from '../src/template';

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

  it('does not interpret $-sequences in filenames', () => {
    expect(templateMessage('{taskFile}', 'my$&file.md', 'out.txt')).toBe('my$&file.md');
    expect(templateMessage('{taskFile}', 'a$1b', 'out.txt')).toBe('a$1b');
    expect(templateMessage('{progressFile}', 'tasks.md', "what'$`up.txt")).toBe("what'$`up.txt");
  });

  it('does not double-substitute when one filename contains the other placeholder', () => {
    expect(templateMessage('{taskFile}', '{progressFile}', 'out.txt')).toBe('{progressFile}');
  });

  it('handles empty template string', () => {
    expect(templateMessage('', 'PRD.md', 'progress.txt')).toBe('');
  });

  it('handles empty filename', () => {
    expect(templateMessage('{taskFile}', '', 'out.txt')).toBe('');
  });
});
