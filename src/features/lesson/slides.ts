/**
 * Turns lesson data into the timed "film" the simulated player shows: an intro slide, one slide per
 * key point and a recap. Every slide carries its narration split into sentences (revealed on the
 * slide as the narrator reaches them) and into caption cues (short lines shown over the stage).
 */

export type SlideKind = 'intro' | 'point' | 'recap';

export interface Cue {
  start: number;
  end: number;
  text: string;
}
export interface SlideSentence {
  text: string;
  start: number;
}
export interface Slide {
  index: number;
  kind: SlideKind;
  start: number;
  end: number;
  /** 1-based position among the point slides; 0 for intro and recap. */
  pointNo: number;
  /** Narration of the slide, in the narration language. */
  text: string;
  sentences: SlideSentence[];
  cues: Cue[];
}
export interface SlideDeck {
  duration: number;
  slides: Slide[];
  pointCount: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Sentence boundaries: a terminator followed by whitespace and a capital / Arabic letter. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  const re = /[.!?؟]\s+(?=[A-Z؀-ۿ«“"(])/gu;
  let from = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push(text.slice(from, m.index + 1).trim());
    from = m.index + m[0].length;
  }
  out.push(text.slice(from).trim());
  return out.filter(Boolean);
}

/** Break a sentence into caption-sized lines, preferring to cut after a comma. */
export function chunkCaption(text: string, max = 58): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && next.length > max) {
      out.push(cur);
      cur = w;
      continue;
    }
    cur = next;
    if (cur.length >= max * 0.55 && /[,;:،؛]$/.test(w)) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  if (out.length > 1 && out[out.length - 1].length < 14) {
    const tail = out.pop()!;
    out[out.length - 1] = `${out[out.length - 1]} ${tail}`;
  }
  return out;
}

function timeline(text: string, start: number, end: number): Pick<Slide, 'sentences' | 'cues'> {
  const parts = splitSentences(text);
  if (!parts.length) return { sentences: [], cues: [] };
  const total = parts.reduce((n, p) => n + p.length, 0) || 1;
  const span = end - start;
  const sentences: SlideSentence[] = [];
  const cues: Cue[] = [];
  let cursor = start;
  for (const part of parts) {
    const len = (span * part.length) / total;
    sentences.push({ text: part, start: cursor });
    const lines = chunkCaption(part);
    const chars = lines.reduce((n, l) => n + l.length, 0) || 1;
    let c = cursor;
    for (const line of lines) {
      const l = (len * line.length) / chars;
      cues.push({ start: c, end: c + l, text: line });
      c += l;
    }
    cursor += len;
  }
  return { sentences, cues };
}

export function buildDeck(input: { duration: number; intro: string; points: string[]; recap: string }): SlideDeck {
  const duration = Math.max(1, input.duration);
  const n = input.points.length;
  let introLen = clamp(duration * 0.07, 4, 12);
  let recapLen = clamp(duration * 0.08, 5, 14);
  if (n === 0) {
    introLen = duration / 2;
    recapLen = duration - introLen;
  } else if (introLen + recapLen > duration * 0.4) {
    introLen = duration * 0.18;
    recapLen = duration * 0.22;
  }
  const pointLen = n ? (duration - introLen - recapLen) / n : 0;

  const slides: Slide[] = [];
  const push = (kind: SlideKind, start: number, len: number, text: string, pointNo: number) => {
    const end = Math.min(duration, start + len);
    slides.push({ index: slides.length, kind, start, end, pointNo, text, ...timeline(text, start, end) });
  };
  push('intro', 0, introLen, input.intro, 0);
  input.points.forEach((p, i) => push('point', introLen + i * pointLen, pointLen, p, i + 1));
  push('recap', duration - recapLen, recapLen, input.recap, 0);
  return { duration, slides, pointCount: n };
}

export function slideIndexAt(deck: SlideDeck, time: number): number {
  let idx = 0;
  for (let i = 0; i < deck.slides.length; i++) if (deck.slides[i].start <= time + 1e-6) idx = i;
  return idx;
}

export function cueAt(slide: Slide, time: number): Cue | undefined {
  let found: Cue | undefined;
  for (const c of slide.cues) if (c.start <= time + 1e-6) found = c;
  return found;
}

/** The short on-slide headline of a point: its first sentence. */
export const headlineOf = (text: string) => splitSentences(text)[0] ?? text;
