import { onBeforeUnmount, ref } from 'vue';
import type { CodeLanguage, ContentFormat, EditorChangePayload, SaveState } from '@/types';
import { normalizeFormat } from './useDocumentFormat';

export interface EditorInitialState {
  title?: string;
  content?: string;
  format?: ContentFormat | string;
  codeLang?: CodeLanguage;
}

export function useEditorState(
  initial: EditorInitialState = {},
  onEmitChange?: (payload: EditorChangePayload) => void,
) {
  const title = ref<string>(initial.title ?? '');
  const content = ref<string>(initial.content ?? '');
  const format = ref<ContentFormat>(normalizeFormat(initial.format));
  const codeLang = ref<CodeLanguage>(initial.codeLang ?? 'typescript');
  const dirty = ref<boolean>(false);
  const saveState = ref<SaveState>('saved');

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  function onDocumentChange(nextState: EditorChangePayload): void {
    saveState.value = 'saved';
    dirty.value = false;
    if (typeof onEmitChange === 'function') {
      onEmitChange(nextState);
    }
  }

  function scheduleDocumentChange(): void {
    dirty.value = true;
    saveState.value = 'saving';
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      onDocumentChange({
        content: content.value,
        format: format.value,
        codeLang: codeLang.value,
      });
    }, 300);
  }

  function updateContent(nextContent: string): void {
    content.value = nextContent;
    scheduleDocumentChange();
  }

  function setFormat(nextFormat: ContentFormat | string): void {
    format.value = normalizeFormat(nextFormat);
    scheduleDocumentChange();
  }

  function setCodeLang(nextLang: CodeLanguage): void {
    codeLang.value = nextLang || 'plaintext';
    scheduleDocumentChange();
  }

  onBeforeUnmount(() => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
  });

  return {
    title,
    content,
    format,
    codeLang,
    dirty,
    saveState,
    updateContent,
    setFormat,
    setCodeLang,
    onDocumentChange,
  };
}
