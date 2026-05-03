export function templateMessage(
  template: string,
  taskFile: string,
  progressFile: string,
): string {
  const map: Record<string, string> = { taskFile, progressFile };
  return template.replace(/\{(taskFile|progressFile)\}/g, (_match, key: string) => map[key]);
}
