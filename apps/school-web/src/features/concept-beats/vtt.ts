export type CaptionCue = { tIn: number; tOut: number; text: string };

function clockToSeconds(raw: string): number {
  const match = raw.trim().match(/(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d+)/);
  if (!match) return 0;
  const hours = match[1] ? Number(match[1]) : 0;
  return hours * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(`0.${match[4]}`);
}

export function parseVtt(raw: string): CaptionCue[] {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);
  const cues: CaptionCue[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].includes('-->')) continue;
    const [start, endPart] = lines[i].split('-->');
    const text: string[] = [];
    i += 1;
    while (i < lines.length && lines[i].trim()) {
      text.push(lines[i].replace(/<[^>]+>/g, '').trim());
      i += 1;
    }
    const spoken = text.join(' ').trim();
    if (!spoken) continue;
    cues.push({
      tIn: clockToSeconds(start),
      tOut: clockToSeconds(endPart.split(' ')[0] ?? ''),
      text: spoken,
    });
  }
  return cues;
}

const ALLOWED_HOST = /(^|\.)((mediadelivery|bunnycdn|b-cdn)\.net|bunny\.net)$/i;

export function isAllowedCaptionUrl(src: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && ALLOWED_HOST.test(url.hostname);
  } catch {
    return false;
  }
}
