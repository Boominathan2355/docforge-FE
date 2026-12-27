import type { DocumentStats } from '@/types';

export function computeDocumentStats(text: string | null | undefined = ''): DocumentStats {
  const raw = String(text ?? '');
  const trimmed = raw.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = raw.length;
  const lines = raw ? raw.split(/\r\n|\r|\n/).length : 0;
  return { words, chars, lines };
}
