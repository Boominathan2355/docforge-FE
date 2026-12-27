import type { CodeLanguage, ContentFormat } from '@/types';

export const CONTENT_FORMATS: readonly ContentFormat[] = ['markdown', 'html', 'code'] as const;

export const SUPPORTED_CODE_LANGUAGES: readonly CodeLanguage[] = [
  'plaintext',
  'javascript',
  'typescript',
  'python',
  'json',
  'bash',
  'sql',
  'yaml',
  'css',
  'html',
] as const;

export function normalizeFormat(format?: string | null): ContentFormat {
  const lower = String(format || '').toLowerCase();
  if (CONTENT_FORMATS.includes(lower as ContentFormat)) {
    return lower as ContentFormat;
  }
  return 'markdown';
}

export function detectContentFormat(
  content?: string | null,
  hint?: string | null,
): ContentFormat {
  if (hint && CONTENT_FORMATS.includes(String(hint).toLowerCase() as ContentFormat)) {
    return normalizeFormat(hint);
  }

  const trimmed = String(content || '').trim();
  if (/^<(?:!doctype|html|section|div|article|p|h[1-6])\b/i.test(trimmed)) {
    return 'html';
  }

  if (/^(?:import|export|const|let|function|class|def|SELECT|CREATE)\b/m.test(trimmed)) {
    return 'code';
  }

  return 'markdown';
}
