export function escapeHtml(str: string | number | null | undefined = ''): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url: string | null | undefined = ''): string {
  const trimmed = String(url ?? '').trim();
  if (/^(https?:\/\/|\/|#)/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

export function sanitizeImageUrl(url: string | null | undefined = ''): string {
  const trimmed = String(url ?? '').trim();
  if (/^(https?:\/\/|\/|#)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

function renderInlineMarkdown(text: string): string {
  let out = escapeHtml(text);
  const protectedTokens: string[] = [];
  const hold = (html: string): string => {
    const idx = protectedTokens.length;
    protectedTokens.push(html);
    return `\u0000TOK${idx}\u0000`;
  };

  out = out.replace(/`([^`]+)`/g, (_match, code: string) => hold(`<code>${code}</code>`));

  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_match, alt: string, url: string) => {
    return hold(`<img src="${escapeHtml(sanitizeImageUrl(url))}" alt="${alt}" loading="lazy" />`);
  });

  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
    return hold(
      `<a href="${escapeHtml(sanitizeUrl(url))}" target="_blank" rel="noopener noreferrer">${label}</a>`,
    );
  });

  out = out.replace(/(https?:\/\/[^\s<>"')\]]+)/gi, (rawUrl: string) => {
    const clean = sanitizeUrl(rawUrl);
    return hold(`<a href="${escapeHtml(clean)}" target="_blank" rel="noopener noreferrer">${rawUrl}</a>`);
  });

  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  out = out.replace(/\u0000TOK(\d+)\u0000/g, (_match, i: string) => protectedTokens[Number(i)] ?? '');
  return out;
}

export function renderMarkdownToHtml(md: string | null | undefined = ''): string {
  const lines = String(md ?? '').replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';

    const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fenceMatch) {
      const lang = escapeHtml(fenceMatch[1] || 'plaintext');
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i] ?? '')) {
        codeLines.push(escapeHtml(lines[i] ?? ''));
        i += 1;
      }
      i += 1;
      html.push(`<pre><code data-lang="${lang}">${codeLines.join('\n')}</code></pre>`);
      continue;
    }

    if (/^\s*$/.test(line)) {
      i += 1;
      continue;
    }

    if (/^(?:---|\*\*\*|___)\s*$/.test(line)) {
      html.push('<hr />');
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 1;
      html.push(`<h${level}>${renderInlineMarkdown(headingMatch[2] ?? '')}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? '')) {
        quoteLines.push(renderInlineMarkdown((lines[i] ?? '').replace(/^>\s?/, '')));
        i += 1;
      }
      html.push(`<blockquote><p>${quoteLines.join('<br />')}</p></blockquote>`);
      continue;
    }

    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(lines[i + 1] ?? '')
    ) {
      const parseRow = (row: string): string[] =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').includes('|') && !/^\s*$/.test(lines[i] ?? '')) {
        rows.push(parseRow(lines[i] ?? ''));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInlineMarkdown(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${renderInlineMarkdown(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      html.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i] ?? '')) {
        const itemText = (lines[i] ?? '').replace(/^\s*[-*]\s+/, '');
        const taskMatch = itemText.match(/^\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          const checked = (taskMatch[1] ?? '').toLowerCase() === 'x' ? 'checked disabled' : 'disabled';
          items.push(
            `<li class="task-item"><input type="checkbox" ${checked} /> ${renderInlineMarkdown(taskMatch[2] ?? '')}</li>`,
          );
        } else {
          items.push(`<li>${renderInlineMarkdown(itemText)}</li>`);
        }
        i += 1;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? '')) {
        const itemText = (lines[i] ?? '').replace(/^\s*\d+\.\s+/, '');
        items.push(`<li>${renderInlineMarkdown(itemText)}</li>`);
        i += 1;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i] ?? '') &&
      !/^(?:#{1,6}\s|```|>\s?|\s*[-*]\s+|\s*\d+\.\s+|(?:---|\*\*\*|___)\s*$)/.test(lines[i] ?? '')
    ) {
      paraLines.push(renderInlineMarkdown(lines[i] ?? ''));
      i += 1;
    }
    html.push(`<p>${paraLines.join('<br />')}</p>`);
  }

  return html.join('\n');
}
