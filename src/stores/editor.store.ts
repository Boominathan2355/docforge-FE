import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type {
  CodeLanguage,
  ContentFormat,
  DocumentStats,
  EditorChangePayload,
  Page,
  SaveState,
} from '@/types';
import { computeDocumentStats } from '@/utils/document-stats';

const DEFAULT_TITLE = 'Untitled Document';
const DEFAULT_CONTENT = '';

export const useEditorStore = defineStore('editor', () => {
  const pageId = ref<string>('pg-rbac');
  const title = ref<string>(DEFAULT_TITLE);
  const content = ref<string>(DEFAULT_CONTENT);
  const format = ref<ContentFormat>('markdown');
  const codeLang = ref<CodeLanguage>('typescript');
  const saveState = ref<SaveState>('saved');
  const dirty = ref<boolean>(false);
  const lastSavedAt = ref<string>(new Date().toISOString());
  const createdBy = ref<string>('Alex Rivera');
  const updatedBy = ref<string>('Alex Rivera');
  const createdAt = ref<string>(new Date().toISOString());
  const updatedAt = ref<string>(new Date().toISOString());

  const stats = computed<DocumentStats>(() => computeDocumentStats(content.value));
  const wordCount = computed<number>(() => stats.value.words);
  const charCount = computed<number>(() => stats.value.chars);
  const isDirty = computed<boolean>(() => dirty.value);

  function loadPage(page: Partial<Page> = {}): void {
    pageId.value = page.id || 'pg-rbac';
    title.value = page.title || DEFAULT_TITLE;
    content.value = page.content ?? DEFAULT_CONTENT;
    format.value = page.format || 'markdown';
    codeLang.value = page.codeLang || 'typescript';
    createdBy.value = page.createdBy || 'Alex Rivera';
    updatedBy.value = page.updatedBy || page.createdBy || 'Alex Rivera';
    createdAt.value = page.createdAt || createdAt.value;
    updatedAt.value = page.updatedAt || updatedAt.value;
    dirty.value = false;
    saveState.value = 'saved';
  }

  function updateContent(nextContent: string): void {
    content.value = nextContent;
    markDirty();
  }

  function setFormat(nextFormat: ContentFormat): void {
    format.value = nextFormat;
    markDirty();
  }

  function setCodeLang(nextLang: CodeLanguage): void {
    codeLang.value = nextLang;
    markDirty();
  }

  function markDirty(): void {
    dirty.value = true;
    saveState.value = 'saving';
  }

  async function persistDraft(
    payload?: Partial<EditorChangePayload> & { actorName?: string },
  ): Promise<boolean> {
    if (payload?.content !== undefined) content.value = payload.content;
    if (payload?.format !== undefined) format.value = payload.format;
    if (payload?.codeLang !== undefined) codeLang.value = payload.codeLang;
    if (payload?.actorName) updatedBy.value = payload.actorName;
    const now = new Date().toISOString();
    dirty.value = false;
    saveState.value = 'saved';
    lastSavedAt.value = now;
    updatedAt.value = now;
    return true;
  }

  async function publishPage(actorName?: string): Promise<{ pageId: string; publishedAt: string }> {
    await persistDraft(actorName ? { actorName } : undefined);
    return { pageId: pageId.value, publishedAt: lastSavedAt.value };
  }

  return {
    pageId,
    title,
    content,
    format,
    codeLang,
    saveState,
    dirty,
    lastSavedAt,
    createdBy,
    updatedBy,
    createdAt,
    updatedAt,
    stats,
    wordCount,
    charCount,
    isDirty,
    loadPage,
    updateContent,
    setFormat,
    setCodeLang,
    markDirty,
    persistDraft,
    publishPage,
  };
});
