export type ContentFormat = 'markdown' | 'html' | 'code';

export type EditorMode = ContentFormat | 'preview';

export type SaveState = 'saved' | 'saving' | 'error';

export type CodeLanguage =
  | 'plaintext'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'json'
  | 'bash'
  | 'sql'
  | 'yaml'
  | 'css'
  | 'html';

export interface DocumentStats {
  words: number;
  chars: number;
  lines: number;
}

export interface EditorChangePayload {
  content: string;
  format: ContentFormat;
  codeLang: CodeLanguage;
  title?: string;
}

export interface EditorSources {
  markdown?: string;
  html?: string;
  code?: string;
}

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  type?: ToastVariant;
  duration?: number;
}

export interface TableColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: (keyof T & string) | (string & {});
  label: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
}
