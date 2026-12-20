import type { Volume } from '@/data/questions';

export type BookPageText = { pdfPage: number; bookPage: number; paragraphs: string[] };
type VolumeData = Record<string, { b: number; p: string[] }>;

/** Turns a page list such as "54–65; 92–102" into every page number it covers, in order. */
export function expandPageRanges(ranges: string): number[] {
  const pages: number[] = [];
  for (const match of ranges.matchAll(/(\d+)(?:\s*[–-]\s*(\d+))?/g)) {
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    for (let page = start; page <= end; page += 1) {
      if (!pages.includes(page)) pages.push(page);
    }
  }
  return pages;
}

const volumeFiles: Partial<Record<Volume, string>> = {
  'Vol 1': '/book/v1.json',
  'Vol 2': '/book/v2.json',
  'Vol 3': '/book/v3.json',
  'Vol 4': '/book/v4.json',
};

const cache = new Map<string, Promise<VolumeData>>();

function loadVolume(volume: Volume): Promise<VolumeData> {
  const file = volumeFiles[volume];
  if (!file) return Promise.resolve({});
  let pending = cache.get(file);
  if (!pending) {
    pending = fetch(file).then((response: Response) => {
      if (!response.ok) throw new Error(`Could not load ${file}`);
      return response.json() as Promise<VolumeData>;
    });
    pending.catch(() => cache.delete(file));
    cache.set(file, pending);
  }
  return pending;
}

/** The book text of every PDF page a question is mapped to, exactly as stored. */
export async function loadQuestionPages(volume: Volume, pdfPages: string): Promise<BookPageText[]> {
  const data = await loadVolume(volume);
  return expandPageRanges(pdfPages)
    .filter((page: number) => data[String(page)])
    .map((page: number) => ({ pdfPage: page, bookPage: data[String(page)].b, paragraphs: data[String(page)].p }));
}
