const ALLOWED_TAGS = new Set<string>([
  'a', 'article', 'b', 'blockquote', 'br', 'code', 'del', 'div', 'em',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'li', 'ol', 'p',
  'pre', 'section', 'span', 'strong', 'table', 'tbody', 'td', 'th', 'thead',
  'tr', 'ul',
]);

const ALLOWED_ATTRS = new Set<string>(['href', 'src', 'alt', 'title', 'class']);

const SAFE_IMAGE_DATA_PATTERN = /^\s*data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]+\s*$/i;
const DANGEROUS_URI_PATTERN = /^\s*(javascript|vbscript|data):/i;

export function sanitizeHtmlFragment(html: string | null | undefined = ''): string {
  const input = String(html ?? '');
  if (typeof DOMParser === 'undefined') {
    return input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(input, 'text/html');

  function cleanNode(node: Node): void {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      const tag = el.tagName.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        el.remove();
        return;
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (name === 'src' && tag === 'img' && SAFE_IMAGE_DATA_PATTERN.test(attr.value)) {
          continue;
        }
        if ((name === 'href' || name === 'src') && DANGEROUS_URI_PATTERN.test(attr.value)) {
          el.setAttribute(attr.name, '#');
        }
      }

      if (tag === 'a') {
        el.setAttribute('rel', 'noopener noreferrer');
        const href = el.getAttribute('href') || '';
        if (/^https?:\/\//i.test(href)) {
          el.setAttribute('target', '_blank');
        }
      }
    }

    for (const child of Array.from(node.childNodes)) {
      cleanNode(child);
    }
  }

  for (const child of Array.from(doc.body.childNodes)) {
    cleanNode(child);
  }

  return doc.body.innerHTML;
}
