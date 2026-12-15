/**
 * Parses multi-line chunk input, skipping blank lines and `#` comment lines.
 */
export function parseChunkLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
}

/**
 * Reads a `.txt` or `.md` File in the browser and extracts valid chunk lines.
 */
export function readTextFileLines(file: File): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      resolve(parseChunkLines(content));
    };
    reader.onerror = () => {
      reject(new Error('Failed to read the selected file.'));
    };
    reader.readAsText(file);
  });
}
