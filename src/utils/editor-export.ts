import type { ContentFormat, EditorMode, EditorSources } from '@/types';
import { escapeHtml, renderMarkdownToHtml } from './markdown-renderer';

export interface ExportDocumentState {
  title?: string;
  content?: string;
  format?: ContentFormat;
}

function slugifyTitle(title?: string): string {
  return (
    String(title || 'document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'document'
  );
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function copyActiveSource(
  mode: EditorMode | string,
  sources: EditorSources,
): Promise<boolean> {
  let text = sources.markdown ?? '';
  if (mode === 'html') text = sources.html ?? '';
  if (mode === 'code') text = sources.code ?? '';

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const temp = document.createElement('textarea');
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand('copy');
    temp.remove();
    return true;
  }
}

export function exportDocumentAsMarkdown(state: ExportDocumentState): void {
  const filename = `${slugifyTitle(state.title)}.md`;
  triggerDownload(filename, state.content ?? '', 'text/markdown;charset=utf-8');
}

export function exportDocumentAsHtml(state: ExportDocumentState): void {
  const title = escapeHtml(state.title || 'DocForge Document');
  const bodyHtml =
    state.format === 'html' ? state.content ?? '' : renderMarkdownToHtml(state.content ?? '');
  const fullHtml = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n<title>${title}</title>\n</head>\n<body>\n${bodyHtml}\n</body>\n</html>`;
  triggerDownload(`${slugifyTitle(state.title)}.html`, fullHtml, 'text/html;charset=utf-8');
}
