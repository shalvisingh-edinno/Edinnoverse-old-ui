/**
 * Remove C++ `//` line and trailing comments from generated sketch text
 * shown in the C++ OUTPUT panel. Preserves `//` inside string literals.
 */
export function stripCppComments(source: string): string {
  const originalLines = source.split('\n');
  const stripped = originalLines.map((line) => {
    let inString = false;
    let result = '';
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && line[i - 1] !== '\\') {
        inString = !inString;
        result += c;
        continue;
      }
      if (!inString && c === '/' && line[i + 1] === '/') {
        break;
      }
      result += c;
    }
    return result.replace(/\s+$/, '');
  });

  const out: string[] = [];
  for (let i = 0; i < stripped.length; i++) {
    const line = stripped[i];
    const original = originalLines[i] ?? '';
    // Drop lines that were only a comment (became empty after strip).
    if (line === '' && original.trim().startsWith('//')) {
      continue;
    }
    out.push(line);
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}
